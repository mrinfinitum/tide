import {randomUUID} from "node:crypto";
import {z} from "zod";
import {emailKey,emailSignInEnabled} from "@/lib/account/config";
import {failure,limitAddress,readJsonRequest,reply} from "@/lib/account/http";
import {hashPassword,newPasswordProblem} from "@/lib/account/password";
import {currentSession} from "@/lib/account/session";
import {completeSignIn} from "@/lib/account/sign-in";
import {accountForEmail,createAccountWithPassword,hitRateLimit,passwordHashFor,setPassword,takeLoginToken} from "@/lib/account/store";
import {cleanCode,codeHash,emailHash,normalizeEmail} from "@/lib/account/tokens";

export const runtime="nodejs";

const bodySchema=z.object({email:z.string().max(320),password:z.string().max(1024),code:z.string().max(20)});
const TAKEN="That email address already has an account. Sign in instead.";

/**
 * POST {email, password, code}: step two. A correct code proves the address is yours, so the account is created
 * with that address and password and this browser is signed in. If the address already belongs to an account
 * with no password (one made from an emailed link), the password is added to it instead.
 */
export async function POST(request:Request){
  if(!emailSignInEnabled())return failure(404,"New accounts need email confirmation, which isn't available right now.");
  const read=await readJsonRequest(request);
  if(!read.ok)return read.response;
  const parsed=bodySchema.safeParse(read.body);
  const email=parsed.success?normalizeEmail(parsed.data.email):null;
  const code=parsed.success?cleanCode(parsed.data.code):null;
  if(!parsed.success||!email)return failure(400,"Enter a valid email address.");
  if(!code)return failure(400,"Enter the 6-digit code from the email.");
  const problem=newPasswordProblem(parsed.data.password,email);
  if(problem)return failure(400,problem);
  try{
    const hash=emailHash(email,emailKey()!);
    // Six tries per address every 15 minutes: guessing a code is hopeless before it expires.
    if(!await limitAddress(request,"signup-verify",3600,30)||!await hitRateLimit(`code:${hash}`,900,6))return failure(429,"Too many tries. Ask for a new code in a few minutes.");
    const token=await takeLoginToken(codeHash(hash,code,emailKey()!));
    if(!token||token.emailHash!==hash||token.purpose!=="sign-in")return failure(400,"That code isn't right, or it has expired. Check the email or ask for a new code.");
    const passwordHash=await hashPassword(parsed.data.password);
    let accountId=await accountForEmail(hash);
    if(accountId){
      if(await passwordHashFor(accountId))return failure(409,TAKEN);
      await setPassword(accountId,passwordHash);
    }else{
      accountId=await createAccountWithPassword(randomUUID(),hash,passwordHash);
      if(!accountId)return failure(409,TAKEN);
    }
    const signedIn=await completeSignIn(accountId,await currentSession());
    return reply({ok:true,purpose:"sign-up",replaced:signedIn.replaced},200,signedIn.cookies);
  }catch{
    return failure(503,"Accounts are unavailable right now. Nothing was created.");
  }
}
