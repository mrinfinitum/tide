import {z} from "zod";
import {emailDailyCap,emailKey,passwordSignInEnabled} from "@/lib/account/config";
import {sendCodeEmail} from "@/lib/account/email";
import {TOO_MANY,failure,limitAddress,readJsonRequest,reply} from "@/lib/account/http";
import {currentSession} from "@/lib/account/session";
import {completeSignIn} from "@/lib/account/sign-in";
import {hitRateLimit,saveLoginToken,takeLoginToken,totpFor,claimTotpStep} from "@/lib/account/store";
import {cleanCode,codeHash,emailHash,newCode,normalizeEmail} from "@/lib/account/tokens";
import {cleanTotpCode,matchTotp,openTotpSecret} from "@/lib/account/totp";
import {endTwoStep,pendingTwoStep} from "@/lib/account/two-step";

export const runtime="nodejs";

const bodySchema=z.discriminatedUnion("method",[
  z.object({method:z.literal("app"),code:z.string().max(20)}),
  z.object({method:z.literal("email-send"),email:z.string().max(320)}),
  z.object({method:z.literal("email"),code:z.string().max(20)}),
]);
const EXPIRED="That sign-in has expired. Please sign in again.";
const WRONG_CODE="That code isn't right, or it has expired. Check it and try again.";

/**
 * POST: the second step of a sign-in, for the browser holding a pending step (see two-step.ts).
 * {method:"app", code}: a code from the authenticator app. {method:"email-send", email}: emails a six-digit code
 * to the address the person signed in with (we keep only its hash, so the page sends it again and it must
 * match). {method:"email", code}: that emailed code. A right code signs the browser in.
 */
export async function POST(request:Request){
  if(!passwordSignInEnabled())return failure(404,"Accounts are not available.");
  const read=await readJsonRequest(request);
  if(!read.ok)return read.response;
  const parsed=bodySchema.safeParse(read.body);
  if(!parsed.success)return failure(400,"Enter the code.");
  const body=parsed.data;
  try{
    const pending=await pendingTwoStep();
    if(!pending)return failure(401,EXPIRED);
    const key=emailKey()!;

    if(body.method==="email-send"){
      if(pending.first!=="password")return failure(400,"Use your authenticator app or a passkey to finish signing in.");
      const email=normalizeEmail(body.email);
      if(!email||emailHash(email,key)!==pending.emailHash)return failure(400,"Enter the email address you signed in with.");
      if(!await limitAddress(request,"email",3600,5)||!await hitRateLimit(`email:${pending.emailHash}`,3600,3))return failure(429,TOO_MANY);
      if(!await hitRateLimit("email:daily",86_400,emailDailyCap()))return failure(429,"The site has sent all its emails for today. Use your authenticator app or a passkey, or try again tomorrow.");
      const code=newCode();
      await saveLoginToken(codeHash(pending.emailHash,code,key),pending.emailHash,"two-step-code",pending.accountId);
      const sent=await sendCodeEmail(email,code,"sign-in");
      if(!sent.ok)return failure(502,"We couldn't send the email just now. Please try again in a few minutes.");
      return reply({ok:true,message:"Code sent. It works once and expires in 15 minutes."});
    }

    // Eight tries per account every 15 minutes, for either kind of code.
    if(!await limitAddress(request,"two-step",900,30)||!await hitRateLimit(`two-step:${pending.accountId}`,900,8))return failure(429,"Too many tries. Wait a few minutes, then try again.");
    if(body.method==="app"){
      const code=cleanTotpCode(body.code);
      if(!code)return failure(400,"Enter the 6-digit code from your authenticator app.");
      const stored=await totpFor(pending.accountId);
      const secret=stored?openTotpSecret(stored.sealed,key):null;
      if(!stored||!secret)return failure(400,"This account has no authenticator app. Use an emailed code or a passkey.");
      const step=matchTotp(secret,code,Date.now(),stored.lastStep);
      if(step===null||!await claimTotpStep(pending.accountId,step))return failure(400,WRONG_CODE);
    }else{
      if(pending.first!=="password")return failure(400,"Use your authenticator app or a passkey to finish signing in.");
      const code=cleanCode(body.code);
      if(!code)return failure(400,"Enter the 6-digit code from the email.");
      const token=await takeLoginToken(codeHash(pending.emailHash,code,key));
      if(!token||token.purpose!=="two-step-code"||token.accountId!==pending.accountId)return failure(400,WRONG_CODE);
    }
    const cleared=await endTwoStep(pending);
    const signedIn=await completeSignIn(pending.accountId,await currentSession());
    return reply({ok:true,purpose:"sign-in",replaced:signedIn.replaced},200,[...cleared,...signedIn.cookies]);
  }catch{
    return failure(503,"Accounts are unavailable right now. Please try again later.");
  }
}
