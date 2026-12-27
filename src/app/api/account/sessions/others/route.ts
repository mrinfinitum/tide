import {accountsEnabled} from "@/lib/account/config";
import {failure,readJsonRequest,reply} from "@/lib/account/http";
import {currentSession} from "@/lib/account/session";
import {deleteOtherSessions} from "@/lib/account/store";

export const runtime="nodejs";

/** POST: signs the account out of every other browser. This browser stays signed in. */
export async function POST(request:Request){
  if(!accountsEnabled())return failure(404,"Accounts are not available.");
  const read=await readJsonRequest(request);
  if(!read.ok)return read.response;
  try{
    const session=await currentSession();
    if(!session)return failure(401,"Not signed in.");
    await deleteOtherSessions(session.accountId,session.tokenHash);
    return reply({ok:true,message:"Signed out of every other browser."});
  }catch{
    return failure(503,"Accounts are unavailable right now. Nothing was changed.");
  }
}
