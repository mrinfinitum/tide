import {z} from "zod";
import {emailKey,passwordSignInEnabled} from "@/lib/account/config";
import {TOO_MANY,failure,humanCheck,limitAddress,readJsonRequest,reply} from "@/lib/account/http";
import {hashPassword,needsRehash,verifyDecoy,verifyPassword} from "@/lib/account/password";
import {startTwoStep} from "@/lib/account/two-step";
import {accountForEmail,hitRateLimit,passwordHashFor,setPassword} from "@/lib/account/store";
import {emailHash,normalizeEmail} from "@/lib/account/tokens";

export const runtime="nodejs";

const bodySchema=z.object({email:z.string().max(320),password:z.string().max(1024)});
const WRONG="That email and password don't match an account.";

/**
 * POST {email, password}: the first step of signing in; a code or a passkey finishes it. A wrong address and a wrong password get the same reply and
 * take the same time, so the form can't be used to find out who has an account.
 */
export async function POST(request:Request){
  if(!passwordSignInEnabled())return failure(404,"Accounts are not available.");
  const read=await readJsonRequest(request);
  if(!read.ok)return read.response;
  const parsed=bodySchema.safeParse(read.body);
  const email=parsed.success?normalizeEmail(parsed.data.email):null;
  if(!parsed.success||!email||!parsed.data.password)return failure(400,"Enter your email address and password.");
  const bot=await humanCheck(request,read.body,"signin");
  if(bot)return bot;
  try{
    const hash=emailHash(email,emailKey()!);
    if(!await limitAddress(request,"signin",900,20)||!await hitRateLimit(`signin:${hash}`,900,10))return failure(429,TOO_MANY);
    const accountId=await accountForEmail(hash);
    const stored=accountId?await passwordHashFor(accountId):null;
    const ok=stored?await verifyPassword(parsed.data.password,stored):await verifyDecoy(parsed.data.password);
    if(!accountId||!stored||!ok)return failure(401,WRONG);
    if(needsRehash(stored))await setPassword(accountId,await hashPassword(parsed.data.password));
    // The password is only the first step: the browser finishes with a code or a passkey (see two-step.ts).
    const step=await startTwoStep(accountId,hash,"password");
    return reply({ok:true,purpose:"two-step",methods:step.methods},200,step.cookies);
  }catch{
    return failure(503,"Accounts are unavailable right now. Please try again later.");
  }
}
