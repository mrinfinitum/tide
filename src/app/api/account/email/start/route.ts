import {z} from "zod";
import {authOrigin,emailDailyCap,emailKey,emailSignInEnabled} from "@/lib/account/config";
import {sendSignInEmail} from "@/lib/account/email";
import {TOO_MANY,failure,humanCheck,limitAddress,readJsonRequest,reply} from "@/lib/account/http";
import {currentSession} from "@/lib/account/session";
import {emailHashForAccount,hitRateLimit,saveLoginToken} from "@/lib/account/store";
import {emailHash,newToken,normalizeEmail,sha256Hex} from "@/lib/account/tokens";

export const runtime="nodejs";

const bodySchema=z.object({email:z.string().max(320),purpose:z.enum(["sign-in","link","confirm"]).default("sign-in")});
const SENT="Check your inbox. The link works once and expires in 15 minutes.";

/**
 * POST {email, purpose}: emails a single-use link. "sign-in" needs no account (the link creates one), "link"
 * adds the address to the signed-in account, and "confirm" confirms deleting it. The reply is the same whether
 * or not the address is known, so it cannot be used to find out who has an account.
 */
export async function POST(request:Request){
  if(!emailSignInEnabled())return failure(404,"Email sign-in is not available.");
  const read=await readJsonRequest(request);
  if(!read.ok)return read.response;
  const parsed=bodySchema.safeParse(read.body);
  const email=parsed.success?normalizeEmail(parsed.data.email):null;
  if(!parsed.success||!email)return failure(400,"Enter a valid email address.");
  const {purpose}=parsed.data;
  // Links for a signed-in account need its session; only the signed-out sign-in link gets the bot check.
  if(purpose==="sign-in"){
    const bot=await humanCheck(request,read.body,"email");
    if(bot)return bot;
  }
  try{
    const hash=emailHash(email,emailKey()!);
    const session=purpose==="sign-in"?null:await currentSession();
    if(purpose!=="sign-in"&&!session)return failure(401,"Sign in first.");
    if(!await limitAddress(request,"email",3600,5)||!await hitRateLimit(`email:${hash}`,3600,3))return failure(429,TOO_MANY);
    // A confirmation goes only to the address already on the account; anything else gets the same reply.
    if(purpose==="confirm"&&await emailHashForAccount(session!.accountId)!==hash)return reply({ok:true,message:SENT});
    if(!await hitRateLimit("email:daily",86_400,emailDailyCap()))return failure(429,"The site has sent its sign-in emails for today. Please try again tomorrow, or use a passkey.");
    const token=newToken();
    await saveLoginToken(sha256Hex(token),hash,purpose,session?.accountId??null);
    // The token travels in the fragment, so it never reaches server logs or page analytics.
    const sent=await sendSignInEmail(email,purpose,`${authOrigin(request)}/account/confirm#t=${token}`);
    if(!sent.ok)return failure(502,"We couldn't send the email just now. Please try again later.");
    return reply({ok:true,message:SENT});
  }catch{
    return failure(503,"Accounts are unavailable right now. Nothing was changed.");
  }
}
