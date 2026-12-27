import "server-only";
import {emailKey} from "./config";
import {currentSession,type CurrentSession} from "./session";
import {emailHashForAccount} from "./store";
import {emailHashSet} from "./tokens";

/**
 * The signed-in account if it is an editor, otherwise null. Editors are the confirmed accounts whose email address
 * is listed in ADMIN_EMAILS (comma-separated, set in the hosting environment, never in the code). Addresses are
 * compared as hashes, the only form in which account emails are stored.
 */
export async function currentAdmin():Promise<CurrentSession|null>{
  const admins=emailHashSet(process.env.ADMIN_EMAILS,emailKey());
  if(!admins.size)return null;
  const session=await currentSession();
  if(!session?.confirmedAt)return null;
  const hash=await emailHashForAccount(session.accountId);
  return hash&&admins.has(hash)?session:null;
}
