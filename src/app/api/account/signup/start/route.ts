import {z} from "zod";
import {emailDailyCap,emailKey,emailSignInEnabled} from "@/lib/account/config";
import {sendCodeEmail} from "@/lib/account/email";
import {TOO_MANY,failure,humanCheck,limitAddress,readJsonRequest,reply} from "@/lib/account/http";
import {newPasswordProblem} from "@/lib/account/password";
import {accountForEmail,hitRateLimit,passwordHashFor,saveLoginToken} from "@/lib/account/store";
import {codeHash,emailHash,newCode,normalizeEmail} from "@/lib/account/tokens";

export const runtime="nodejs";

const bodySchema=z.object({email:z.string().max(320),password:z.string().max(1024)});

/**
 * POST {email, password}: step one of creating an account. Checks the address and password and emails a
 * six-digit code. Nothing is created yet and the password is not kept: the page sends it again with the code.
 */
export async function POST(request:Request){
  if(!emailSignInEnabled())return failure(404,"New accounts need email confirmation, which isn't available right now.");
  const read=await readJsonRequest(request);
  if(!read.ok)return read.response;
  const parsed=bodySchema.safeParse(read.body);
  const email=parsed.success?normalizeEmail(parsed.data.email):null;
  if(!parsed.success||!email)return failure(400,"Enter a valid email address.");
  const problem=newPasswordProblem(parsed.data.password,email);
  if(problem)return failure(400,problem);
  const bot=await humanCheck(request,read.body,"signup");
  if(bot)return bot;
  try{
    const hash=emailHash(email,emailKey()!);
    const existing=await accountForEmail(hash);
    if(existing&&await passwordHashFor(existing))return failure(409,"That email address already has an account. Sign in instead.");
    if(!await limitAddress(request,"signup",3600,10)||!await hitRateLimit(`email:${hash}`,3600,3))return failure(429,TOO_MANY);
    if(!await hitRateLimit("email:daily",86_400,emailDailyCap()))return failure(429,"The site has sent all its emails for today. Please try again tomorrow.");
    const code=newCode();
    await saveLoginToken(codeHash(hash,code,emailKey()!),hash,"sign-in",null);
    const sent=await sendCodeEmail(email,code);
    if(!sent.ok)return failure(502,"We couldn't send the email just now. Please try again in a few minutes.");
    return reply({ok:true,message:"Code sent."});
  }catch{
    return failure(503,"Accounts are unavailable right now. Nothing was created.");
  }
}
