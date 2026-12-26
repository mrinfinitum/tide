"use client";

import {PREFERENCE_FIELDS,PREFERENCE_LABELS} from "@/lib/account/fields";
import {writePreferenceCookie} from "@/lib/account/sync-client";
import {callAccount,type Replaced} from "./account-api";

/**
 * Shown once after signing in when this browser had its own settings and the account's saved ones were used.
 * "Keep this browser's" puts the browser's choices back and saves them to the account.
 */
export function ReplacedNotice({replaced,onDone}:{replaced:Replaced;onDone:()=>void}){
  const fields=PREFERENCE_FIELDS.filter((field)=>replaced[field]!==undefined);
  const keepBrowser=async()=>{
    for(const field of fields){
      const value=replaced[field]!;
      writePreferenceCookie(field,value);
      await callAccount("preferences",{field,value},"PUT");
    }
    onDone();
  };
  return <div role="status" className="rounded-[16px] border hairline bg-[var(--raised)] p-5">
    <p className="text-[15px]">Using your saved settings.</p>
    <p className="mt-1 text-[13px] leading-6 text-muted">This browser had its own {fields.map((field)=>PREFERENCE_LABELS[field].toLowerCase()).join(", ")}. Your account&apos;s saved choice is now in use here.</p>
    <div className="mt-4 flex flex-wrap gap-2">
      <button type="button" onClick={onDone} className="pill pill-active !py-1.5">Use saved settings</button>
      <button type="button" onClick={()=>void keepBrowser()} className="pill !py-1.5 text-muted hover:text-ink">Keep this browser&apos;s instead</button>
    </div>
  </div>;
}
