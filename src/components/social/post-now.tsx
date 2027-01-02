"use client";
import {useActionState,useState} from "react";
import {checkPostNow,postNow,type PostNowState} from "@/app/social/publish-actions";

// Publishes an accepted picture post to Instagram. The first press only opens a confirm step, because posting can't be
// undone from here, and a post still booked in Business Suite would go out twice.

function Result({state}:{state:PostNowState|null}){
  if(!state)return null;
  return <p role={state.ok?"status":"alert"} className={`mt-3 text-sm ${state.ok?"":"text-rust"}`}>{state.message}{state.url&&<> <a href={state.url} target="_blank" rel="noreferrer noopener" className="text-link">Open it on Instagram</a></>}</p>;
}

export function PostNow({versionId,contentHash,plannedFor,byHand,lastProblem}:{versionId:string;contentHash:string;
  /** The planned time in words, while it is still ahead. */
  plannedFor:string|null;
  /** The other platforms of this post, which still go out by hand. */
  byHand:string|null;
  /** Why the last try posted nothing. */
  lastProblem:string|null}){
  const [open,setOpen]=useState(false);
  const [state,act,busy]=useActionState<PostNowState|null,FormData>(postNow,null);
  return <section className="card mt-4 p-5 md:p-7" aria-labelledby="post-now">
    <h2 id="post-now" className="text-[16px] font-medium">Post to Instagram now</h2>
    <p className="mt-1 text-sm text-muted">Publishes exactly the version you accepted to @frontier.drift, with its alt text and AI label setting.{byHand?` ${byHand} still goes out by hand.`:""}</p>
    {lastProblem&&!state&&<p className="mt-3 text-sm text-rust">The last try posted nothing. {lastProblem}</p>}
    {!open?<button type="button" className="pill mt-4" onClick={()=>setOpen(true)}>Post now…</button>
      :<form action={act} className="mt-4">
        <input type="hidden" name="versionId" value={versionId}/><input type="hidden" name="contentHash" value={contentHash}/>
        {plannedFor&&<p className="text-sm">It&apos;s planned for <strong className="font-medium">{plannedFor}</strong>. If it&apos;s booked in Business Suite, delete that booking first, or it will go out twice.</p>}
        <label className="mt-3 flex items-start gap-2 text-sm"><input type="checkbox" name="notBooked" value="yes" required className="mt-1"/><span>It isn&apos;t booked for Instagram in Business Suite, or I&apos;ve deleted that booking.</span></label>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="submit" disabled={busy} className="pill pill-active">{busy?"Posting, keep this page open…":"Post to Instagram now"}</button>
          <button type="button" disabled={busy} className="pill" onClick={()=>setOpen(false)}>Cancel</button>
        </div>
      </form>}
    <Result state={state}/>
  </section>;
}

/** Shown while a try has no recorded result: it is still running, or it never reported back. */
export function PostNowUnsettled({postId,startedAt}:{postId:string;startedAt:string}){
  const [state,act,busy]=useActionState<PostNowState|null,FormData>(checkPostNow,null);
  return <section className="card mt-4 p-5 md:p-7" aria-labelledby="post-now">
    <h2 id="post-now" className="text-[16px] font-medium">Posting to Instagram, not confirmed yet</h2>
    <p className="mt-1 text-sm text-muted">Started {startedAt}. Don&apos;t post it by hand until this is settled. Checking only reads from Instagram.</p>
    <form action={act}><input type="hidden" name="postId" value={postId}/><button type="submit" disabled={busy} className="pill mt-4">{busy?"Checking…":"Check what happened"}</button></form>
    <Result state={state}/>
  </section>;
}
