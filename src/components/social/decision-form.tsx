"use client";
import {useActionState,useState} from "react";
import {acceptVersion,rejectVersion,type DecisionState} from "@/app/social/actions";

// The two buttons. Accept records approval of exactly this version (its hash is in the form). Reject opens a box for
// the change request, which is required.
export function DecisionForm({versionId,contentHash,number}:{versionId:string;contentHash:string;number:number}){
  const [accepted,accept,accepting]=useActionState<DecisionState|null,FormData>(acceptVersion,null);
  const [rejected,reject,rejecting]=useActionState<DecisionState|null,FormData>(rejectVersion,null);
  const [open,setOpen]=useState(false);
  const result=rejected??accepted;
  const busy=accepting||rejecting;
  return <div className="mt-5 border-t border-[var(--line)] pt-5">
    <div className="flex flex-wrap items-center gap-2">
      <form action={accept}>
        <input type="hidden" name="versionId" value={versionId}/><input type="hidden" name="contentHash" value={contentHash}/>
        <button disabled={busy} className="pill pill-active px-5 py-2 text-[15px]">Accept v{number}</button>
      </form>
      <button type="button" disabled={busy} onClick={()=>setOpen((v)=>!v)} aria-expanded={open} className="pill px-5 py-2 text-[15px]">Reject with changes</button>
    </div>
    {open&&<form action={reject} className="mt-3 max-w-2xl">
      <input type="hidden" name="versionId" value={versionId}/><input type="hidden" name="contentHash" value={contentHash}/>
      <label htmlFor={`change-${versionId}`} className="meta">What should change?</label>
      <textarea id={`change-${versionId}`} name="changeRequest" required maxLength={4000} rows={4}
        className="mt-1.5 block w-full rounded-lg border border-[var(--line)] bg-transparent p-3 text-[15px] leading-6"/>
      <button disabled={busy} className="pill mt-2 px-5 py-2 text-[15px]">Send back</button>
    </form>}
    {result&&<p role="status" className={`mt-3 text-sm ${result.ok?"":"text-rust"}`}>{result.message}</p>}
  </div>;
}
