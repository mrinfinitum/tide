// Browser side of preference sync. The existing cookie writers keep working exactly as before; when the
// "fd-account=1" hint is present they also hand the new value to the account, a moment later. Signed-out
// browsers send nothing. This module holds no provider logic and no secrets.

import {PREFERENCE_COOKIES,type PreferenceField} from "./fields";

const HINT="fd-account=1";
const DELAY_MS=600;
const timers=new Map<PreferenceField,ReturnType<typeof setTimeout>>();

export function signedInHint():boolean{
  return typeof document!=="undefined"&&document.cookie.split("; ").includes(HINT);
}

/** Queue one preference for the account (null = back to the site default). Later calls replace earlier ones. */
export function syncPreference(field:PreferenceField,value:string|null){
  if(!signedInHint())return;
  clearTimeout(timers.get(field));
  timers.set(field,setTimeout(()=>{
    timers.delete(field);
    void fetch("/api/account/preferences",{
      method:"PUT",headers:{"content-type":"application/json"},body:JSON.stringify({field,value}),keepalive:true,
    }).catch(()=>{});
  },DELAY_MS));
}

/** Writes a preference cookie in the same raw format the site's own writers use. */
export function writePreferenceCookie(field:PreferenceField,value:string|null){
  const secure=window.location.protocol==="https:"?"; Secure":"";
  const name=PREFERENCE_COOKIES[field];
  document.cookie=value===null
    ?`${name}=; Path=/; Max-Age=0; SameSite=Lax${secure}`
    :`${name}=${value}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
}
