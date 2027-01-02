"use client";
import {useActionState} from "react";
import {cancelSchedule,checkPublish,postNow,schedulePost,type PublishState} from "@/app/social/publish-actions";

// Publishing an accepted Instagram picture. Scheduling for its planned time comes first. Post now is a separate option,
// closed until opened. Both need the owner's word that the post isn't also booked in Business Suite, which the app
// can't see: a booking left there would go out as well.

type Action=(state:PublishState|null,form:FormData)=>Promise<PublishState>;

function Result({state}:{state:PublishState|null}){
  if(!state)return null;
  return <p role={state.ok?"status":"alert"} className={`mt-3 text-sm ${state.ok?"":"text-rust"}`}>{state.message}{state.url&&<> <a href={state.url} target="_blank" rel="noreferrer noopener" className="text-link">Open it on Instagram</a></>}</p>;
}

function PublishForm({action,versionId,contentHash,button,busyText,primary}:{action:Action;versionId:string;contentHash:string;button:string;busyText:string;primary:boolean}){
  const [state,act,busy]=useActionState<PublishState|null,FormData>(action,null);
  return <form action={act} className="mt-3">
    <input type="hidden" name="versionId" value={versionId}/><input type="hidden" name="contentHash" value={contentHash}/>
    <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="notBooked" value="yes" required className="mt-1"/><span>It isn&apos;t booked for Instagram in Business Suite, or I&apos;ve deleted that booking.</span></label>
    <button type="submit" disabled={busy} className={`pill mt-3 ${primary?"pill-active":""}`}>{busy?busyText:button}</button>
    <Result state={state}/>
  </form>;
}

/** A form with one button that names the post. */
function PostForm({action,postId,button,busyText}:{action:Action;postId:string;button:string;busyText:string}){
  const [state,act,busy]=useActionState<PublishState|null,FormData>(action,null);
  return <form action={act}><input type="hidden" name="postId" value={postId}/><button type="submit" disabled={busy} className="pill mt-4">{busy?busyText:button}</button><Result state={state}/></form>;
}

const Panel=({title,children}:{title:string;children:React.ReactNode})=><section id="publish" className="card mt-4 scroll-mt-6 p-5 md:p-7" aria-labelledby="publish-title">
  <h2 id="publish-title" className="text-[16px] font-medium">{title}</h2>{children}
</section>;

export function PublishPanel({postId,versionId,contentHash,window,scheduled,problem,byHand,lastProblem}:{postId:string;versionId:string;contentHash:string;
  /** When a scheduled post goes out, in words. */
  window:string;
  scheduled:boolean;
  /** Why it can't be scheduled, or null. */
  problem:string|null;
  /** The other platforms of this post, which still go out by hand. */
  byHand:string|null;
  /** Why the last try posted nothing. */
  lastProblem:string|null}){
  const ids={versionId,contentHash};
  return <Panel title={scheduled?"Scheduled for Instagram":"Publish to Instagram"}>
    {scheduled?<><p className="mt-1 text-sm">{window}. It goes out exactly as you accepted it, with its alt text and AI label setting.</p>
        <p className="meta mt-1">A newer version or a Reject stops it.{byHand?` ${byHand} still goes out by hand.`:""}</p>
        <PostForm action={cancelSchedule} postId={postId} button="Cancel schedule" busyText="Canceling…"/></>
      :<><p className="mt-1 text-sm text-muted">Sends exactly the version you accepted to @frontier.drift, with its alt text and AI label setting.{byHand?` ${byHand} still goes out by hand.`:""}</p>
        {lastProblem&&<p className="mt-3 text-sm text-rust">The last try posted nothing. {lastProblem}</p>}
        {problem?<p className="mt-3 text-sm">It can&apos;t be scheduled: {problem}</p>
          :<><p className="mt-3 text-sm">Goes out <strong className="font-medium">{window}</strong>.</p>
            <PublishForm action={schedulePost} {...ids} button="Schedule it" busyText="Scheduling…" primary/></>}</>}
    <details className="mt-5 border-t border-[var(--line)] pt-4 text-sm"><summary className="cursor-pointer">Post it now instead</summary>
      <p className="mt-2 text-muted">Goes live on Instagram right away. The app can&apos;t undo it.</p>
      <PublishForm action={postNow} {...ids} button="Post to Instagram now" busyText="Posting, keep this page open…" primary={false}/>
    </details>
  </Panel>;
}

/** Shown while a try has no recorded result: it is still running, or it never reported back. */
export function PublishUnsettled({postId,startedAt}:{postId:string;startedAt:string}){
  return <Panel title="Posting to Instagram, not confirmed yet">
    <p className="mt-1 text-sm text-muted">Started {startedAt}. Don&apos;t post it by hand until this is settled. Checking only reads from Instagram.</p>
    <PostForm action={checkPublish} postId={postId} button="Check what happened" busyText="Checking…"/>
  </Panel>;
}
