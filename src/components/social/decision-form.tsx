"use client";
import {useActionState,useRef,useState,useSyncExternalStore} from "react";
import {acceptVersion,acceptWithEdits,dropVersion,rejectVersion,type DecisionState} from "@/app/social/actions";
import {copyField} from "@/lib/social/owner-edit-fields";
import type {Platform} from "@/lib/social/content";

/** The words the owner may edit before accepting, as the page shows them. */
export interface EditableCopy{
  captions:{platform:Platform;name:string;text:string;max:number;best?:number}[];
  youtubeTitle?:string;
  alts:{index:number;label:string;text:string}[];
}

// The three buttons. Accept records approval of exactly this version (its hash is in the form). Reject with changes
// opens a box for the change request, which is required. Reject completely opens a confirm step with an optional
// reason: the post is then not to be posted in any version. Edit copy opens the words for editing; saving accepts the
// edited copy as a new version.
// Whatever the owner types in any of the three boxes is saved as a draft in this browser 700 ms after they stop typing
// (and when a field loses focus). A box holding a draft opens again after a reload, with the text put back. Only the
// box's own button records anything, and a draft is cleared once that succeeds. A failed send keeps it.

type Box="changes"|"drop"|"edit";
const DRAFT_EVENT="social-review-draft";
const draftKey=(box:Box,versionId:string)=>`social-review-draft:${box}:${versionId}`;
const readDraft=(key:string)=>{try{return localStorage.getItem(key)??"";}catch{return "";}};
function writeDraft(key:string,value:string|null){
  try{if(value)localStorage.setItem(key,value);else localStorage.removeItem(key);}catch{/* storage off: nothing to save */}
  window.dispatchEvent(new Event(DRAFT_EVENT));
}
const subscribe=(notify:()=>void)=>{
  window.addEventListener("storage",notify);window.addEventListener(DRAFT_EVENT,notify);
  return ()=>{window.removeEventListener("storage",notify);window.removeEventListener(DRAFT_EVENT,notify);};
};
/** Whether this browser holds a draft for the box. The server cannot know, so it renders none. */
const useHasDraft=(key:string)=>useSyncExternalStore(subscribe,()=>readDraft(key)!=="",()=>false);

type Field=HTMLInputElement|HTMLTextAreaElement;
const typedFields=(form:HTMLFormElement)=>[...form.elements].filter((el):el is Field=>(el instanceof HTMLTextAreaElement||(el instanceof HTMLInputElement&&el.type!=="hidden"))&&Boolean(el.name));

/** A form whose typed fields save themselves as a draft once typing stops, and get a saved draft back when it appears.
 *  Its note says when the draft is saved, and offers to discard it. */
function DraftForm({draft,action,className,children}:{draft:string;action:(form:FormData)=>void;className:string;children:React.ReactNode}){
  const has=useHasDraft(draft);
  const [typing,setTyping]=useState(false);
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const formRef=useRef<HTMLFormElement|null>(null);
  const save=()=>{
    if(timer.current)clearTimeout(timer.current);
    const f=formRef.current;if(!f)return;
    const fields=typedFields(f);
    // Nothing changed from what the page showed, or every box empty: no draft to keep.
    const changed=fields.some((el)=>el.value!==el.defaultValue);
    writeDraft(draft,changed?JSON.stringify(Object.fromEntries(fields.map((el)=>[el.name,el.value]))):null);
    setTyping(false);
  };
  const discard=()=>{if(timer.current)clearTimeout(timer.current);formRef.current?.reset();writeDraft(draft,null);setTyping(false);};
  const restore=(f:HTMLFormElement)=>{
    try{const saved=JSON.parse(readDraft(draft)||"{}") as Record<string,string>;for(const el of typedFields(f))if(typeof saved[el.name]==="string")el.value=saved[el.name];}catch{/* unreadable draft: leave the fields as the page set them */}
  };
  // A callback ref runs when the form mounts, which is when a saved draft goes back into its fields.
  const attach=(f:HTMLFormElement|null)=>{formRef.current=f;if(f)restore(f);};
  // React empties a form's fields after every action, a failed one too. A draft still held then (the send failed) goes
  // straight back. After a successful send the draft is already cleared, so the fields stay empty.
  const afterReset=()=>setTimeout(()=>{if(formRef.current)restore(formRef.current);},0);
  return <form ref={attach} action={action} className={className} onReset={afterReset}
    onInput={()=>{setTyping(true);if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(save,700);}} onBlur={save}>
    {children}
    <p aria-live="polite" className="meta min-h-4">{typing?"Saving…":has?<>Draft saved in this browser. Nothing is sent until you press the button. <button type="button" onClick={discard} className="underline underline-offset-2">Discard draft</button></>:null}</p>
  </form>;
}

export function DecisionForm({versionId,contentHash,number,copy}:{versionId:string;contentHash:string;number:number;copy:EditableCopy}){
  const editKey=draftKey("edit",versionId),changesKey=draftKey("changes",versionId),dropKey=draftKey("drop",versionId);
  const hasEdit=useHasDraft(editKey),hasChanges=useHasDraft(changesKey),hasDrop=useHasDraft(dropKey);
  // null: no box opened or closed yet, so a box holding a draft opens itself. "none": the owner closed the boxes.
  const [open,setOpen]=useState<Box|"none"|null>(null);
  // Once a box's action succeeds, its draft is cleared and the box closes, here inside the action.
  const thenClear=(send:typeof rejectVersion,box:Box)=>async(state:DecisionState|null,form:FormData)=>{
    const result=await send(state,form);
    if(result.ok){writeDraft(draftKey(box,versionId),null);setOpen("none");}
    return result;
  };
  const [accepted,accept,accepting]=useActionState<DecisionState|null,FormData>(acceptVersion,null);
  const [rejected,reject,rejecting]=useActionState<DecisionState|null,FormData>(thenClear(rejectVersion,"changes"),null);
  const [dropped,drop,dropping]=useActionState<DecisionState|null,FormData>(thenClear(dropVersion,"drop"),null);
  const [edited,saveEdits,saving]=useActionState<DecisionState|null,FormData>(thenClear(acceptWithEdits,"edit"),null);
  const shown:Box|null=open==="none"?null:open??(hasEdit?"edit":hasChanges?"changes":hasDrop?"drop":null);
  const toggle=(box:Box)=>setOpen(shown===box?"none":box);
  const tag=(box:Box,has:boolean)=>has&&shown!==box?" · draft":"";
  const result=edited??dropped??rejected??accepted;
  const busy=accepting||rejecting||dropping||saving;
  const field="mt-1.5 block w-full rounded-lg border border-[var(--line)] bg-transparent p-3 text-[15px] leading-6";
  return <div className="mt-5 border-t border-[var(--line)] pt-5">
    <div className="flex flex-wrap items-center gap-2">
      <form action={accept}>
        <input type="hidden" name="versionId" value={versionId}/><input type="hidden" name="contentHash" value={contentHash}/>
        <button disabled={busy} className="pill pill-active px-5 py-2 text-[15px]">Accept v{number}</button>
      </form>
      <button type="button" disabled={busy} onClick={()=>toggle("edit")} aria-expanded={shown==="edit"} className="pill px-5 py-2 text-[15px]">Edit copy{tag("edit",hasEdit)}</button>
      <button type="button" disabled={busy} onClick={()=>toggle("changes")} aria-expanded={shown==="changes"} className="pill px-5 py-2 text-[15px]">Reject with changes{tag("changes",hasChanges)}</button>
      <button type="button" disabled={busy} onClick={()=>toggle("drop")} aria-expanded={shown==="drop"} className="pill px-5 py-2 text-[15px] text-rust">Reject completely{tag("drop",hasDrop)}</button>
    </div>
    {shown==="edit"&&<DraftForm draft={editKey} action={saveEdits} className="mt-4 max-w-2xl space-y-4">
      <input type="hidden" name="versionId" value={versionId}/><input type="hidden" name="contentHash" value={contentHash}/>
      <p className="text-sm">Change the words, then accept. Your copy is saved as a new version and accepted. The image, video, platforms and time stay as they are.</p>
      {copy.youtubeTitle!==undefined&&<div>
        <label htmlFor={`edit-${versionId}-yt`} className="meta">YouTube title, within 100 characters</label>
        <input id={`edit-${versionId}-yt`} name={copyField.youtubeTitle} defaultValue={copy.youtubeTitle} required maxLength={100} className={field}/>
      </div>}
      {copy.captions.map((c)=><div key={c.platform}>
        <label htmlFor={`edit-${versionId}-${c.platform}`} className="meta">{c.name} caption{c.best?`, best within ${c.best} characters`:""}</label>
        <textarea id={`edit-${versionId}-${c.platform}`} name={copyField.caption(c.platform)} defaultValue={c.text} maxLength={c.max}
          rows={Math.min(14,Math.max(3,c.text.split("\n").length+1))} className={field}/>
      </div>)}
      {copy.alts.map((a)=><div key={a.index}>
        <label htmlFor={`edit-${versionId}-alt-${a.index}`} className="meta">{a.label}</label>
        <textarea id={`edit-${versionId}-alt-${a.index}`} name={copyField.alt(a.index)} defaultValue={a.text} maxLength={1500} rows={2} className={field}/>
      </div>)}
      <button disabled={busy} className="pill pill-active px-5 py-2 text-[15px]">Accept with my edits</button>
    </DraftForm>}
    {shown==="drop"&&<DraftForm draft={dropKey} action={drop} className="mt-3 max-w-2xl">
      <input type="hidden" name="versionId" value={versionId}/><input type="hidden" name="contentHash" value={contentHash}/>
      <p className="text-sm">This post will not be posted, in this or any version.</p>
      <label htmlFor={`drop-${versionId}`} className="meta mt-3 block">Why? (optional)</label>
      <textarea id={`drop-${versionId}`} name="changeRequest" maxLength={4000} rows={2}
        className="mt-1.5 block w-full rounded-lg border border-[var(--line)] bg-transparent p-3 text-[15px] leading-6"/>
      <button disabled={busy} className="pill mt-1 px-5 py-2 text-[15px] text-rust">Reject completely</button>
    </DraftForm>}
    {shown==="changes"&&<DraftForm draft={changesKey} action={reject} className="mt-3 max-w-2xl">
      <input type="hidden" name="versionId" value={versionId}/><input type="hidden" name="contentHash" value={contentHash}/>
      <label htmlFor={`change-${versionId}`} className="meta">What should change?</label>
      <textarea id={`change-${versionId}`} name="changeRequest" required maxLength={4000} rows={4}
        className="mt-1.5 block w-full rounded-lg border border-[var(--line)] bg-transparent p-3 text-[15px] leading-6"/>
      <button disabled={busy} className="pill mt-1 px-5 py-2 text-[15px]">Send back</button>
    </DraftForm>}
    {result&&<p role="status" className={`mt-3 text-sm ${result.ok?"":"text-rust"}`}>{result.message}</p>}
  </div>;
}
