import QRCode from "qrcode";
import {z} from "zod";
import {CONFIRM_MINUTES,emailKey,passwordSignInEnabled} from "@/lib/account/config";
import {failure,readJsonRequest,reply} from "@/lib/account/http";
import {currentSession} from "@/lib/account/session";
import {deleteTotp,hitRateLimit,saveTotp,totpFor,claimTotpStep} from "@/lib/account/store";
import {base32Decode,cleanTotpCode,matchTotp,newTotpSecret,openTotpSecret,sealTotpSecret,totpUri} from "@/lib/account/totp";

export const runtime="nodejs";

const bodySchema=z.discriminatedUnion("action",[
  z.object({action:z.literal("start")}),
  z.object({action:z.literal("confirm"),secret:z.string().max(64),code:z.string().max(20)}),
  z.object({action:z.literal("remove"),code:z.string().max(20).optional()}),
]);

/**
 * POST, signed in: sets up or removes the authenticator app.
 * {action:"start"}: a new secret with its QR code; nothing is saved yet. {action:"confirm", secret, code}: a
 * code from the app proves it was added, and only then is the secret saved (encrypted). {action:"remove",
 * code?}: needs a current code, or a sign-in in the last few minutes (for a lost phone, sign in with an emailed
 * code first).
 */
export async function POST(request:Request){
  if(!passwordSignInEnabled())return failure(404,"Accounts are not available.");
  const read=await readJsonRequest(request);
  if(!read.ok)return read.response;
  const parsed=bodySchema.safeParse(read.body);
  if(!parsed.success)return failure(400,"Enter the code.");
  const body=parsed.data;
  try{
    const session=await currentSession();
    if(!session)return failure(401,"Sign in first.");
    const key=emailKey()!;
    if(body.action==="start"){
      const secret=newTotpSecret();
      const uri=totpUri(secret);
      const svg=await QRCode.toString(uri,{type:"svg",margin:1,errorCorrectionLevel:"M"});
      return reply({ok:true,secret,uri,qr:`data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`});
    }
    if(!await hitRateLimit(`totp:${session.accountId}`,900,10))return failure(429,"Too many tries. Wait a few minutes, then try again.");
    const code=body.code===undefined?null:cleanTotpCode(body.code);
    if(body.action==="confirm"){
      if(base32Decode(body.secret)?.length!==20)return failure(400,"Start again to get a new QR code.");
      if(!code)return failure(400,"Enter the 6-digit code your app shows.");
      const step=matchTotp(body.secret,code,Date.now());
      if(step===null)return failure(400,"That code doesn't match. Check the app's clock is set automatically, then try the newest code.");
      await saveTotp(session.accountId,sealTotpSecret(body.secret,key),step);
      return reply({ok:true,message:"Authenticator app added. You'll use it when you sign in with your password."});
    }
    const stored=await totpFor(session.accountId);
    if(!stored)return reply({ok:true});
    const fresh=session.confirmedAt!==null&&Date.now()-Date.parse(session.confirmedAt)<CONFIRM_MINUTES*60_000;
    if(!fresh){
      const secret=openTotpSecret(stored.sealed,key);
      const step=code&&secret?matchTotp(secret,code,Date.now(),stored.lastStep):null;
      if(step===null||!await claimTotpStep(session.accountId,step))return failure(400,code?"That code isn't right. Try the newest code in your app.":"Enter a code from your authenticator app to remove it.");
    }
    await deleteTotp(session.accountId);
    return reply({ok:true,message:"Authenticator app removed. Sign-in now finishes with an emailed code or a passkey."});
  }catch{
    return failure(503,"Accounts are unavailable right now. Nothing was changed.");
  }
}
