import {CONFIRM_MINUTES,accountsEnabled} from "@/lib/account/config";
import {failure,readJsonRequest,reply} from "@/lib/account/http";
import {currentSession,signedOutCookies} from "@/lib/account/session";
import {deleteAccount} from "@/lib/account/store";

export const runtime="nodejs";

/**
 * POST: permanently deletes the signed-in account and everything kept with it (password, passkeys, email hash,
 * sessions, preferences). Needs a sign-in, password, passkey or email confirmation from the last few minutes. This browser's own preference
 * cookies are left alone.
 */
export async function POST(request:Request){
  if(!accountsEnabled())return failure(404,"Accounts are not available.");
  const read=await readJsonRequest(request);
  if(!read.ok)return read.response;
  try{
    const session=await currentSession();
    if(!session)return failure(401,"Not signed in.");
    const confirmed=session.confirmedAt?Date.parse(session.confirmedAt):0;
    if(Date.now()-confirmed>CONFIRM_MINUTES*60_000)return failure(403,"Confirm it's you first: enter your password, use a passkey or confirm by email.");
    await deleteAccount(session.accountId);
    return reply({ok:true},200,signedOutCookies());
  }catch{
    return failure(503,"Accounts are unavailable right now. Nothing was deleted.");
  }
}
