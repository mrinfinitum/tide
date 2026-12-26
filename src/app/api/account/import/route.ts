import {accountsEnabled} from "@/lib/account/config";
import {failure,readJsonRequest,reply} from "@/lib/account/http";
import {PREFERENCE_FIELDS,applyPreference,importSchema,normalizePreference,type PreferenceField} from "@/lib/account/preferences";
import {currentSession,preferenceCookies} from "@/lib/account/session";
import {loadPreferences,savePreferences} from "@/lib/account/store";

export const runtime="nodejs";

/** POST an export file: restores its preferences to the signed-in account and to this browser. */
export async function POST(request:Request){
  if(!accountsEnabled())return failure(404,"Accounts are not available.");
  const read=await readJsonRequest(request,32_768);
  if(!read.ok)return read.response;
  const parsed=importSchema.safeParse(read.body);
  if(!parsed.success)return failure(400,"That file isn't a Frontier Drift account export.");
  try{
    const session=await currentSession();
    if(!session)return failure(401,"Not signed in.");
    let {preferences}=await loadPreferences(session.accountId);
    const now=new Date().toISOString();
    const restored:Partial<Record<PreferenceField,string|null>>={};
    for(const field of PREFERENCE_FIELDS){
      const entry=parsed.data.preferences[field] as {value?:unknown}|undefined;
      if(!entry||typeof entry!=="object"||!("value" in entry))continue;
      const value=normalizePreference(field,entry.value as string|null);
      if(value===undefined)continue;
      preferences=applyPreference(preferences,field,value,now);
      restored[field]=value;
    }
    await savePreferences(session.accountId,preferences);
    return reply({ok:true,restored:Object.keys(restored)},200,preferenceCookies(restored));
  }catch{
    return failure(503,"Accounts are unavailable right now. Nothing was changed.");
  }
}
