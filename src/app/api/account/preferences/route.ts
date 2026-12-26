import {z} from "zod";
import {accountsEnabled} from "@/lib/account/config";
import {failure,readJsonRequest,reply} from "@/lib/account/http";
import {MAX_TRACKERS_VALUE} from "@/lib/frontier/trackers-cookie";
import {PREFERENCE_FIELDS,applyPreference,normalizePreference} from "@/lib/account/preferences";
import {currentSession,signedOutCookies} from "@/lib/account/session";
import {hitRateLimit,loadPreferences,savePreferences} from "@/lib/account/store";

export const runtime="nodejs";

const bodySchema=z.object({field:z.enum(PREFERENCE_FIELDS),value:z.string().max(MAX_TRACKERS_VALUE).nullable()});

/**
 * PUT {field, value}: keeps one preference on the signed-in account. The browser has already written its own
 * cookie; this only updates the account's copy. null means "back to the site default".
 */
export async function PUT(request:Request){
  if(!accountsEnabled())return failure(404,"Accounts are not available.");
  const read=await readJsonRequest(request);
  if(!read.ok)return read.response;
  const parsed=bodySchema.safeParse(read.body);
  if(!parsed.success)return failure(400,"Unknown preference.");
  const value=normalizePreference(parsed.data.field,parsed.data.value);
  if(value===undefined)return failure(400,"That value isn't valid for this preference.");
  try{
    const session=await currentSession();
    // A stale hint cookie is removed so the browser stops sending changes.
    if(!session)return failure(401,"Not signed in.",signedOutCookies());
    if(!await hitRateLimit(`prefs:${session.accountId}`,3600,600))return failure(429,"Too many changes. Your browser still has them; try again later.");
    const {preferences}=await loadPreferences(session.accountId);
    await savePreferences(session.accountId,applyPreference(preferences,parsed.data.field,value,new Date().toISOString()));
    return reply({ok:true});
  }catch{
    return failure(503,"Accounts are unavailable right now. Your browser still has the change.");
  }
}
