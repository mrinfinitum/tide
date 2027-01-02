"use client";
import {useActionState,useState} from "react";
import {acceptVersion,acceptWithEdits,dropVersion,rejectVersion,type DecisionState} from "@/app/social/actions";
import {copyField} from "@/lib/social/owner-edit-fields";
import type {Platform} from "@/lib/social/content";

/** The words the owner may edit before accepting, as the page shows them. */
export interface EditableCopy{
  captions:{platform:Platform;name:string;text:string;max:number}[];
  youtubeTitle?:string;
  alts:{index:number;label:string;text:string}[];
}

// The three buttons. Accept records approval of exactly this version (its hash is in the form). Reject with changes
// opens a box for the change request, which is required. Reject completely opens a confirm step with an optional
// reason: the post is then not to be posted in any version. Edit copy opens the words for editing; saving accepts the
// edited copy as a new version.
export function DecisionForm({versionId,contentHash,number,copy}:{versionId:string;contentHash:string;number:number;copy:EditableCopy}){
  const [accepted,accept,accepting]=useActionState<DecisionState|null,FormData>(acceptVersion,null);
  const [rejected,reject,rejecting]=useActionState<DecisionState|null,FormData>(rejectVersion,null);
  const [dropped,drop,dropping]=useActionState<DecisionState|null,FormData>(dropVersion,null);
  const [edited,saveEdits,saving]=useActionState<DecisionState|null,FormData>(acceptWithEdits,null);
  const [open,setOpen]=useState<"changes"|"drop"|"edit"|null>(null);
  const result=edited??dropped??rejected??accepted;
  const busy=accepting||rejecting||dropping||saving;
  const field="mt-1.5 block w-full rounded-lg border border-[var(--line)] bg-transparent p-3 text-[15px] leading-6";
  return <div className="mt-5 border-t border-[var(--line)] pt-5">
    <div className="flex flex-wrap items-center gap-2">
      <form action={accept}>
        <input type="hidden" name="versionId" value={versionId}/><input type="hidden" name="contentHash" value={contentHash}/>
        <button disabled={busy} className="pill pill-active px-5 py-2 text-[15px]">Accept v{number}</button>
      </form>
      <button type="button" disabled={busy} onClick={()=>setOpen((v)=>v==="edit"?null:"edit")} aria-expanded={open==="edit"} className="pill px-5 py-2 text-[15px]">Edit copy</button>
      <button type="button" disabled={busy} onClick={()=>setOpen((v)=>v==="changes"?null:"changes")} aria-expanded={open==="changes"} className="pill px-5 py-2 text-[15px]">Reject with changes</button>
      <button type="button" disabled={busy} onClick={()=>setOpen((v)=>v==="drop"?null:"drop")} aria-expanded={open==="drop"} className="pill px-5 py-2 text-[15px] text-rust">Reject completely</button>
    </div>
    {open==="edit"&&<form action={saveEdits} className="mt-4 max-w-2xl space-y-4">
      <input type="hidden" name="versionId" value={versionId}/><input type="hidden" name="contentHash" value={contentHash}/>
      <p className="text-sm">Change the words, then accept. Your copy is saved as a new version and accepted. The image, video, platforms and time stay as they are.</p>
      {copy.youtubeTitle!==undefined&&<div>
        <label htmlFor={`edit-${versionId}-yt`} className="meta">YouTube title</label>
        <input id={`edit-${versionId}-yt`} name={copyField.youtubeTitle} defaultValue={copy.youtubeTitle} required maxLength={100} className={field}/>
      </div>}
      {copy.captions.map((c)=><div key={c.platform}>
        <label htmlFor={`edit-${versionId}-${c.platform}`} className="meta">{c.name} caption</label>
        <textarea id={`edit-${versionId}-${c.platform}`} name={copyField.caption(c.platform)} defaultValue={c.text} maxLength={c.max}
          rows={Math.min(14,Math.max(3,c.text.split("\n").length+1))} className={field}/>
      </div>)}
      {copy.alts.map((a)=><div key={a.index}>
        <label htmlFor={`edit-${versionId}-alt-${a.index}`} className="meta">{a.label}</label>
        <textarea id={`edit-${versionId}-alt-${a.index}`} name={copyField.alt(a.index)} defaultValue={a.text} maxLength={1500} rows={2} className={field}/>
      </div>)}
      <button disabled={busy} className="pill pill-active px-5 py-2 text-[15px]">Accept with my edits</button>
    </form>}
    {open==="drop"&&<form action={drop} className="mt-3 max-w-2xl">
      <input type="hidden" name="versionId" value={versionId}/><input type="hidden" name="contentHash" value={contentHash}/>
      <p className="text-sm">This post will not be posted, in this or any version.</p>
      <label htmlFor={`drop-${versionId}`} className="meta mt-3 block">Why? (optional)</label>
      <textarea id={`drop-${versionId}`} name="changeRequest" maxLength={4000} rows={2}
        className="mt-1.5 block w-full rounded-lg border border-[var(--line)] bg-transparent p-3 text-[15px] leading-6"/>
      <button disabled={busy} className="pill mt-2 px-5 py-2 text-[15px] text-rust">Reject completely</button>
    </form>}
    {open==="changes"&&<form action={reject} className="mt-3 max-w-2xl">
      <input type="hidden" name="versionId" value={versionId}/><input type="hidden" name="contentHash" value={contentHash}/>
      <label htmlFor={`change-${versionId}`} className="meta">What should change?</label>
      <textarea id={`change-${versionId}`} name="changeRequest" required maxLength={4000} rows={4}
        className="mt-1.5 block w-full rounded-lg border border-[var(--line)] bg-transparent p-3 text-[15px] leading-6"/>
      <button disabled={busy} className="pill mt-2 px-5 py-2 text-[15px]">Send back</button>
    </form>}
    {result&&<p role="status" className={`mt-3 text-sm ${result.ok?"":"text-rust"}`}>{result.message}</p>}
  </div>;
}
