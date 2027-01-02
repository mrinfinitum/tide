"use client";

import {useRouter} from "next/navigation";
import {useId} from "react";

export interface FindableName {slug:string;name:string;group:string}

/** Type a company or person and go straight to their tracker page. The browser suggests names as you type; picking one
 *  opens it, and Enter opens the first name that starts with what was typed. */
export function TrackerFind({names,className=""}:{names:readonly FindableName[];className?:string}){
  const router=useRouter();
  const id=useId();
  const exact=(value:string)=>names.find((n)=>n.name.toLowerCase()===value.trim().toLowerCase());
  const go=(value:string)=>{
    const typed=value.trim().toLowerCase();
    const hit=exact(value)??(typed.length>=2?names.find((n)=>n.name.toLowerCase().startsWith(typed))??names.find((n)=>n.name.toLowerCase().includes(typed)):undefined);
    if(hit)router.push(`/tracker/${hit.slug}`);
  };
  return <form role="search" className={className} onSubmit={(event)=>{event.preventDefault();go(String(new FormData(event.currentTarget).get("q")??""));}}>
    <label htmlFor={id} className="eyebrow">Find a company or person</label>
    <input id={id} name="q" list={`${id}-names`} autoComplete="off" spellCheck={false} placeholder="Nvidia, Sam Altman, Bitcoin…"
      onChange={(event)=>{if(exact(event.currentTarget.value))go(event.currentTarget.value);}}
      className="mt-2 w-full rounded-full bg-[var(--raised)] px-4 py-2.5 text-[16px] shadow-[inset_0_0_0_1px_var(--hairline)] outline-none placeholder:text-muted focus:shadow-[inset_0_0_0_1.5px_var(--ink)]"/>
    <datalist id={`${id}-names`}>{names.map((n)=><option key={n.slug} value={n.name}>{n.group}</option>)}</datalist>
  </form>;
}
