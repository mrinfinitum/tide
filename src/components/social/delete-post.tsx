"use client";
import {useActionState,useState} from "react";
import {deletePosted,keepPosted,type TakedownState} from "@/app/social/takedown-actions";

// Delete on a live post. The first press only asks. Instagram posts go right away when the app may delete them, and the
// rest wait for the social-media session, so until then the owner can still keep the post.

function Result({state}:{state:TakedownState|null}){
  return state?<p role={state.ok?"status":"alert"} className={`mt-1.5 text-[13px] ${state.ok?"":"text-rust"}`}>{state.message}</p>:null;
}

export function DeletePost({postedId,label,platform,instant}:{postedId:string;label:string;platform:string;
  /** The app can delete it itself. */
  instant:boolean}){
  const [asking,setAsking]=useState(false);
  const [state,act,busy]=useActionState<TakedownState|null,FormData>(deletePosted,null);
  if(!asking)return <><button type="button" onClick={()=>setAsking(true)} className="mt-1.5 text-[13px] text-rust underline underline-offset-2">Delete<span className="sr-only"> {label} from {platform}</span></button><Result state={state}/></>;
  return <form action={act} className="mt-2 border-t border-[var(--line)] pt-2">
    <input type="hidden" name="postedId" value={postedId}/><input type="hidden" name="confirm" value="yes"/>
    <p className="text-[13px] leading-snug">{instant?`Delete this from ${platform} now? Its likes and comments go too, and it can't be undone.`:`Delete this from ${platform}? The social manager takes it down by hand. You can cancel until then.`}</p>
    <div className="mt-2 flex flex-wrap gap-1.5">
      <button type="submit" disabled={busy} className="pill pill-sm text-rust">{busy?"Deleting…":"Yes, delete it"}</button>
      <button type="button" disabled={busy} onClick={()=>setAsking(false)} className="pill pill-sm">Keep it</button>
    </div>
    <Result state={state}/>
  </form>;
}

/** Shown on a post the owner asked to delete that is still up. */
export function DeleteRequested({postedId,when,detail}:{postedId:string;when:string;detail:string|null}){
  const [state,act,busy]=useActionState<TakedownState|null,FormData>(keepPosted,null);
  return <form action={act} className="mt-1.5">
    <input type="hidden" name="postedId" value={postedId}/>
    <p className="text-[13px] leading-snug text-rust">Still up. You asked to delete it {when}.{detail?` ${detail}`:""}</p>
    <button type="submit" disabled={busy} className="mt-1 text-[13px] underline underline-offset-2">{busy?"Canceling…":"Cancel, keep it up"}</button>
    <Result state={state}/>
  </form>;
}
