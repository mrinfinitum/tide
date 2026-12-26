import {z} from "zod";
import {passwordSignInEnabled} from "@/lib/account/config";
import {TOO_MANY,failure,readJsonRequest,reply} from "@/lib/account/http";
import {verifyPassword} from "@/lib/account/password";
import {currentSession} from "@/lib/account/session";
import {hitRateLimit,markSessionConfirmed,passwordHashFor} from "@/lib/account/store";

export const runtime="nodejs";

const bodySchema=z.object({password:z.string().min(1).max(1024)});

/** POST {password}: confirms it's really you (before deleting the account). */
export async function POST(request:Request){
  if(!passwordSignInEnabled())return failure(404,"Accounts are not available.");
  const read=await readJsonRequest(request);
  if(!read.ok)return read.response;
  const parsed=bodySchema.safeParse(read.body);
  if(!parsed.success)return failure(400,"Enter your password.");
  try{
    const session=await currentSession();
    if(!session)return failure(401,"Not signed in.");
    if(!await hitRateLimit(`password:${session.accountId}`,900,10))return failure(429,TOO_MANY);
    const stored=await passwordHashFor(session.accountId);
    if(!stored||!await verifyPassword(parsed.data.password,stored))return failure(403,"That password isn't right.");
    await markSessionConfirmed(session.tokenHash);
    return reply({ok:true,purpose:"confirm"});
  }catch{
    return failure(503,"Accounts are unavailable right now. Nothing was changed.");
  }
}
