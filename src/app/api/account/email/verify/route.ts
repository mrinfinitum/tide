import {randomUUID} from "node:crypto";
import {z} from "zod";
import {emailSignInEnabled} from "@/lib/account/config";
import {TOO_MANY,failure,limitAddress,readJsonRequest,reply} from "@/lib/account/http";
import {currentSession} from "@/lib/account/session";
import {completeSignIn} from "@/lib/account/sign-in";
import {accountForEmail,createAccountWithEmail,linkEmail,markSessionConfirmed,takeLoginToken,totpFor} from "@/lib/account/store";
import {startTwoStep} from "@/lib/account/two-step";
import {sha256Hex} from "@/lib/account/tokens";

export const runtime="nodejs";

const bodySchema=z.object({token:z.string().min(20).max(100)});

/** POST {token}: uses an emailed link once. The page posts it only after the person presses Continue. */
export async function POST(request:Request){
  if(!emailSignInEnabled())return failure(404,"Email sign-in is not available.");
  const read=await readJsonRequest(request);
  if(!read.ok)return read.response;
  const parsed=bodySchema.safeParse(read.body);
  if(!parsed.success)return failure(400,"That link is not complete. Copy the whole link from the email.");
  try{
    if(!await limitAddress(request,"email-verify",3600,30))return failure(429,TOO_MANY);
    const link=await takeLoginToken(sha256Hex(parsed.data.token));
    if(!link)return failure(400,"That link has expired or was already used. Ask for a new one.");
    const session=await currentSession();

    if(link.purpose==="sign-in"){
      const existing=await accountForEmail(link.emailHash);
      // An emailed link is one factor: an account with an authenticator app also needs its code (or a passkey).
      if(existing&&await totpFor(existing)){
        const step=await startTwoStep(existing,link.emailHash,"email");
        return reply({ok:true,purpose:"two-step",methods:step.methods},200,step.cookies);
      }
      const accountId=existing??await createAccountWithEmail(randomUUID(),link.emailHash);
      const signedIn=await completeSignIn(accountId,session);
      return reply({ok:true,purpose:"sign-in",replaced:signedIn.replaced},200,signedIn.cookies);
    }
    if(link.purpose==="link"){
      if(!link.accountId||!await linkEmail(link.accountId,link.emailHash))return failure(409,"That address is already used by another account, so it wasn't added.");
      return reply({ok:true,purpose:"link"});
    }
    if(!session||session.accountId!==link.accountId)return failure(401,"Open the link in the browser where you're signed in, then ask for a new one.");
    await markSessionConfirmed(session.tokenHash);
    return reply({ok:true,purpose:"confirm"});
  }catch{
    return failure(503,"Accounts are unavailable right now. Nothing was changed.");
  }
}
