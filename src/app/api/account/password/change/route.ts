import {z} from "zod";
import {CONFIRM_MINUTES,passwordSignInEnabled} from "@/lib/account/config";
import {TOO_MANY,failure,readJsonRequest,reply} from "@/lib/account/http";
import {hashPassword,newPasswordProblem,verifyPassword} from "@/lib/account/password";
import {currentSession} from "@/lib/account/session";
import {deleteOtherSessions,emailHashForAccount,hitRateLimit,passwordHashFor,setPassword} from "@/lib/account/store";

export const runtime="nodejs";

const bodySchema=z.object({current:z.string().max(1024).optional(),next:z.string().max(1024)});

/**
 * POST {current?, next}: sets a new password and signs out every other browser. Needs the current password, or
 * a sign-in in the last few minutes (which is how a forgotten password is replaced: sign in by emailed link,
 * then set a new one). The account must have an email address to sign in with.
 */
export async function POST(request:Request){
  if(!passwordSignInEnabled())return failure(404,"Accounts are not available.");
  const read=await readJsonRequest(request);
  if(!read.ok)return read.response;
  const parsed=bodySchema.safeParse(read.body);
  if(!parsed.success)return failure(400,"Enter a new password.");
  try{
    const session=await currentSession();
    if(!session)return failure(401,"Not signed in.");
    if(!await emailHashForAccount(session.accountId))return failure(400,"Add an email address first, so the password has something to sign in with.");
    if(!await hitRateLimit(`password:${session.accountId}`,900,10))return failure(429,TOO_MANY);
    const problem=newPasswordProblem(parsed.data.next);
    if(problem)return failure(400,problem);
    const stored=await passwordHashFor(session.accountId);
    const fresh=Date.now()-(session.confirmedAt?Date.parse(session.confirmedAt):0)<CONFIRM_MINUTES*60_000;
    const proved=parsed.data.current&&stored?await verifyPassword(parsed.data.current,stored):false;
    if(!proved&&!fresh)return failure(403,stored?"Your current password isn't right.":"Sign in again first, then set a password.");
    await setPassword(session.accountId,await hashPassword(parsed.data.next));
    await deleteOtherSessions(session.accountId,session.tokenHash);
    return reply({ok:true,message:"Password saved. Any other browsers signed in to this account are now signed out."});
  }catch{
    return failure(503,"Accounts are unavailable right now. Nothing was changed.");
  }
}
