import {randomUUID} from "node:crypto";
import {z} from "zod";
import {emailKey,passwordSignInEnabled} from "@/lib/account/config";
import {TOO_MANY,failure,limitAddress,readJsonRequest,reply} from "@/lib/account/http";
import {hashPassword,newPasswordProblem} from "@/lib/account/password";
import {currentSession} from "@/lib/account/session";
import {completeSignIn} from "@/lib/account/sign-in";
import {createAccountWithPassword} from "@/lib/account/store";
import {emailHash,normalizeEmail} from "@/lib/account/tokens";

export const runtime="nodejs";

const bodySchema=z.object({email:z.string().max(320),password:z.string().max(1024)});

/**
 * POST {email, password}: creates an account and signs this browser in. The address is stored only as a keyed
 * hash and the password only as an scrypt hash. If the address already has an account, nothing is created.
 */
export async function POST(request:Request){
  if(!passwordSignInEnabled())return failure(404,"Accounts are not available.");
  const read=await readJsonRequest(request);
  if(!read.ok)return read.response;
  const parsed=bodySchema.safeParse(read.body);
  const email=parsed.success?normalizeEmail(parsed.data.email):null;
  if(!parsed.success||!email)return failure(400,"Enter a valid email address.");
  const problem=newPasswordProblem(parsed.data.password,email);
  if(problem)return failure(400,problem);
  try{
    if(!await limitAddress(request,"signup",3600,10))return failure(429,TOO_MANY);
    const accountId=await createAccountWithPassword(randomUUID(),emailHash(email,emailKey()!),await hashPassword(parsed.data.password));
    if(!accountId)return failure(409,"That email address already has an account. Sign in instead.");
    const signedIn=await completeSignIn(accountId,await currentSession());
    return reply({ok:true,purpose:"sign-up",replaced:signedIn.replaced},200,signedIn.cookies);
  }catch{
    return failure(503,"Accounts are unavailable right now. Nothing was created.");
  }
}
