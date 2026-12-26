import "server-only";
import {cookies} from "next/headers";
import {browserPreferences,mergePreferences,type PreferenceField} from "./preferences";
import {endSession,preferenceCookies,startSession,type CurrentSession} from "./session";
import {loadPreferences,savePreferences} from "./store";

export type SignInResult={cookies:string[];replaced:Partial<Record<PreferenceField,string>>};

/**
 * Finishes any sign-in (passkey or emailed link): ends an older session in this browser, starts a new one, and
 * merges this browser's preferences with the account's (see mergePreferences). Returns the cookies to set and
 * any browser choices the account's values replaced, so the page can offer to keep them instead.
 */
export async function completeSignIn(accountId:string,previous:CurrentSession|null):Promise<SignInResult>{
  const ended=previous?await endSession(previous):[];
  const started=await startSession(accountId);
  const jar=await cookies();
  const {preferences}=await loadPreferences(accountId);
  const merged=mergePreferences(preferences,browserPreferences((name)=>jar.get(name)?.value),new Date().toISOString());
  if(merged.accountChanged)await savePreferences(accountId,merged.account);
  return {cookies:[...ended,...started,...preferenceCookies(merged.cookies)],replaced:merged.replaced};
}
