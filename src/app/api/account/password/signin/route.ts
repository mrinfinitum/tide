import {z} from "zod";
import {emailKey,passwordSignInEnabled} from "@/lib/account/config";
import {TOO_MANY,failure,humanCheck,limitAddress,readJsonRequest,reply} from "@/lib/account/http";
import {hashPassword,needsRehash,verifyDecoy,verifyPassword} from "@/lib/account/password";
import {currentSession} from "@/lib/account/session";
import {completeSignIn} from "@/lib/account/sign-in";
import {accountForEmail,hitRateLimit,passwordHashFor,setPassword} from "@/lib/account/store";
import {emailHash,normalizeEmail} from "@/lib/account/tokens";

export const runtime="nodejs";

const bodySchema=z.object({email:z.string().max(320),password:z.string().max(1024)});
const WRONG="That email and password don't match an account.";

/**
 * POST {email, password}: signs this browser in. A wrong address and a wrong password get the same reply and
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
    const signedIn=await completeSignIn(accountId,await currentSession());
    return reply({ok:true,purpose:"sign-in",replaced:signedIn.replaced},200,signedIn.cookies);
  }catch{
    return failure(503,"Accounts are unavailable right now. Please try again later.");
  }
}
