"use client";
import {useActionState,useEffect,useRef,useState,useSyncExternalStore} from "react";
import {useRouter} from "next/navigation";
import {acceptWithEdits,dropVersion,rejectVersion,type DecisionState} from "@/app/social/actions";

import {decisionFormId} from "@/lib/social/owner-edit-fields";

// The three buttons. Accept records approval of exactly this version (its hash is in the form). If the owner has
// changed any words in the previews above, Accept saves them as the next version and accepts that instead. Reject with
// changes opens a box for the change request, which is required. Reject completely opens a confirm step with an
// optional reason: the post is then not to be posted in any version.
// Whatever the owner types, in the previews or in either box, is saved as a draft in this browser 700 ms after they stop typing
// (and when a field loses focus). A box holding a draft opens again after a reload, with the text put back. Only the
// box's own button records anything, and a draft is cleared once that succeeds. A failed send keeps it.

type Box="changes"|"drop"|"edit";
/** What can be open under the buttons. "anyway" asks before accepting a version that was rejected and not changed since. */
type Panel=Exclude<Box,"edit">|"anyway";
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
function DraftForm({draft,action,className,id,onDirty,note=true,children}:{draft:string;action:(form:FormData)=>void;className:string;id?:string;onDirty?:(dirty:boolean)=>void;note?:boolean;children:React.ReactNode}){
  const has=useHasDraft(draft);
  const [typing,setTyping]=useState(false);
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const formRef=useRef<HTMLFormElement|null>(null);
  const dirtyRef=useRef(onDirty);
  useEffect(()=>{dirtyRef.current=onDirty;});
  const changedFields=(f:HTMLFormElement)=>typedFields(f).some((el)=>el.value!==el.defaultValue);
  const save=()=>{
    if(timer.current)clearTimeout(timer.current);
    timer.current=null;
    const f=formRef.current;if(!f)return;
    // Nothing changed from what the page showed, or every box empty: no draft to keep.
    const changed=changedFields(f);
    writeDraft(draft,changed?JSON.stringify(Object.fromEntries(typedFields(f).map((el)=>[el.name,el.value]))):null);
    dirtyRef.current?.(changed);
    setTyping(false);
  };
  const saveRef=useRef(save);
  useEffect(()=>{saveRef.current=save;});
  // Typing in any field of this form, including fields placed elsewhere on the page with the form attribute.
  useEffect(()=>{
    const mine=(event:Event)=>(event.target as Field|null)?.form===formRef.current&&formRef.current!==null;
    const onInput=(event:Event)=>{if(!mine(event))return;setTyping(true);if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(()=>saveRef.current(),700);};
    // Only when typing is still unsaved: a field also loses focus as the page closes after an Accept, and saving then
    // would bring back the draft the Accept just cleared.
    const onLeave=(event:Event)=>{if(mine(event)&&timer.current)saveRef.current();};
    document.addEventListener("input",onInput);document.addEventListener("focusout",onLeave);
    return ()=>{document.removeEventListener("input",onInput);document.removeEventListener("focusout",onLeave);if(timer.current)clearTimeout(timer.current);};
  },[]);
  const restore=(f:HTMLFormElement)=>{
    try{const saved=JSON.parse(readDraft(draft)||"{}") as Record<string,string>;for(const el of typedFields(f))if(typeof saved[el.name]==="string"&&el.value!==saved[el.name]){el.value=saved[el.name];el.dispatchEvent(new Event("input",{bubbles:true}));}}catch{/* unreadable draft: leave the fields as the page set them */}
    dirtyRef.current?.(changedFields(f));
  };
  const discard=()=>{if(timer.current)clearTimeout(timer.current);timer.current=null;formRef.current?.reset();writeDraft(draft,null);dirtyRef.current?.(false);setTyping(false);};
  // A saved draft goes back into the fields once, when the form first mounts. React calls this ref again on every
  // re-render (with null, then the same form); restoring then would put back the last saved draft over what was just
  // typed, undoing the keystroke. So only a new form element restores, and the null call is ignored.
  const attach=(f:HTMLFormElement|null)=>{if(f&&formRef.current!==f){formRef.current=f;restore(f);}};
  // React empties a form's fields after every action, a failed one too. A draft still held then (the send failed) goes
  // straight back. After a successful send the draft is already cleared, so the fields stay as the page set them.
  const afterReset=()=>setTimeout(()=>{if(formRef.current)restore(formRef.current);},0);
  return <form ref={attach} id={id} action={action} className={className} onReset={afterReset}>
    {children}
    {note&&<p aria-live="polite" className="meta min-h-4 basis-full">{typing?"Saving…":has?<>Draft saved in this browser. Nothing is sent until you press the button. <button type="button" onClick={discard} className="underline underline-offset-2">Discard draft</button></>:null}</p>}
  </form>;
}

export function DecisionForm({versionId,contentHash,number,unchanged=false}:{versionId:string;contentHash:string;number:number;
  /** The owner rejected this exact version and no newer one has arrived. */
  unchanged?:boolean}){
  const editKey=draftKey("edit",versionId),changesKey=draftKey("changes",versionId),dropKey=draftKey("drop",versionId);
  const hasChanges=useHasDraft(changesKey),hasDrop=useHasDraft(dropKey);
  const router=useRouter();
  // Whether any words in the previews differ from this version's.
  const [edited,setEdited]=useState(false);
  // null: no box opened or closed yet, so a box holding a draft opens itself. "none": the owner closed the boxes.
  const [open,setOpen]=useState<Panel|"none"|null>(null);
  // Once a box's action succeeds, its draft is cleared and the box closes, here inside the action.
  const thenClear=(send:typeof rejectVersion,box:Box)=>async(state:DecisionState|null,form:FormData)=>{
    const result=await send(state,form);
    if(result.ok){writeDraft(draftKey(box,versionId),null);setOpen("none");if(box==="edit")setEdited(false);}
    // Every decision goes back to the queue. The draft is cleared first, above, so it cannot come back.
    if(result.ok&&result.goTo)router.push(result.goTo);
    return result;
  };
  // Accept sends the words as they stand in the previews: unchanged, it accepts this version; changed, it saves them as
  // the next version and accepts that.
  const [accepted,accept,accepting]=useActionState<DecisionState|null,FormData>(thenClear(acceptWithEdits,"edit"),null);
  const [rejected,reject,rejecting]=useActionState<DecisionState|null,FormData>(thenClear(rejectVersion,"changes"),null);
  const [dropped,drop,dropping]=useActionState<DecisionState|null,FormData>(thenClear(dropVersion,"drop"),null);
  // Words changed here make a new version, so only an untouched one needs the extra step.
  const askFirst=unchanged&&!edited;
  const wanted=open==="none"?null:open??(hasChanges?"changes":hasDrop?"drop":null);
  const shown:Panel|null=wanted==="anyway"&&!askFirst?null:wanted;
  const toggle=(box:Panel)=>setOpen(shown===box?"none":box);
  const tag=(box:Exclude<Box,"edit">,has:boolean)=>has&&shown!==box?" · draft":"";
  const result=dropped??rejected??accepted;
  const busy=accepting||rejecting||dropping;
  return <div className="mt-5 border-t border-[var(--line)] pt-5">
    <div className="flex flex-wrap items-center gap-2">
      <DraftForm id={decisionFormId(versionId)} draft={editKey} action={accept} onDirty={setEdited} note={false} className="contents">
        <input type="hidden" name="versionId" value={versionId}/><input type="hidden" name="contentHash" value={contentHash}/>
        {askFirst?shown==="anyway"&&<input type="hidden" name="acceptAnyway" value="yes"/>
          :<button disabled={busy} className="pill pill-active px-5 py-2 text-[15px]">{edited?"Accept with my edits":`Accept v${number}`}</button>}
      </DraftForm>
      {askFirst&&<button type="button" disabled={busy} onClick={()=>toggle("anyway")} aria-expanded={shown==="anyway"} className="pill px-5 py-2 text-[15px]">Accept it anyway</button>}
      <button type="button" disabled={busy} onClick={()=>toggle("changes")} aria-expanded={shown==="changes"} className="pill px-5 py-2 text-[15px]">Reject with changes{tag("changes",hasChanges)}</button>
      <button type="button" disabled={busy} onClick={()=>toggle("drop")} aria-expanded={shown==="drop"} className="pill px-5 py-2 text-[15px] text-rust">Reject completely{tag("drop",hasDrop)}</button>
    </div>
    {edited&&<p aria-live="polite" className="meta mt-2">Your edits are saved as a draft in this browser. Nothing is sent until you press Accept.</p>}
    {shown==="anyway"&&<div className="mt-3 max-w-2xl">
      <p className="text-sm">v{number} hasn&apos;t changed since you rejected it. Accept it exactly as it is?</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="submit" form={decisionFormId(versionId)} disabled={busy} className="pill pill-active px-5 py-2 text-[15px]">Yes, accept v{number} unchanged</button>
        <button type="button" disabled={busy} onClick={()=>setOpen("none")} className="pill px-5 py-2 text-[15px]">No, wait for a new version</button>
      </div>
    </div>}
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
