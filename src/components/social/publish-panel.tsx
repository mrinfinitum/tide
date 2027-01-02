"use client";
import {useActionState} from "react";
import {cancelSchedule,checkPublish,postNow,schedulePost,type PublishState} from "@/app/social/publish-actions";

// Publishing an accepted post on one platform. Scheduling for its planned time comes first. Post now is a separate
// option, closed until opened. Both need the owner's word that the post isn't also booked there by hand, which the app
// can't see: a booking left there would go out as well.

type Action=(state:PublishState|null,form:FormData)=>Promise<PublishState>;
type Channel="instagram"|"x";
const WORDS:Record<Channel,{name:string;account:string;notBooked:string;sends:string}>={
  instagram:{name:"Instagram",account:"@frontier.drift",notBooked:"It isn't booked for Instagram in Business Suite, or I've deleted that booking.",sends:"with its alt text and AI label setting"},
  x:{name:"X",account:"@frontier_drift",notBooked:"It isn't scheduled on X by hand, or I've deleted that booking.",sends:"with its alt text and AI label setting"},
};

function Result({state,platform}:{state:PublishState|null;platform:Channel}){
  if(!state)return null;
  return <p role={state.ok?"status":"alert"} className={`mt-3 text-sm ${state.ok?"":"text-rust"}`}>{state.message}{state.url&&<> <a href={state.url} target="_blank" rel="noreferrer noopener" className="text-link">Open it on {WORDS[platform].name}</a></>}</p>;
}

function PublishForm({action,platform,versionId,contentHash,button,busyText,primary}:{action:Action;platform:Channel;versionId:string;contentHash:string;button:string;busyText:string;primary:boolean}){
  const [state,act,busy]=useActionState<PublishState|null,FormData>(action,null);
  return <form action={act} className="mt-3">
    <input type="hidden" name="platform" value={platform}/><input type="hidden" name="versionId" value={versionId}/><input type="hidden" name="contentHash" value={contentHash}/>
    <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="notBooked" value="yes" required className="mt-1"/><span>{WORDS[platform].notBooked}</span></label>
    <button type="submit" disabled={busy} className={`pill mt-3 ${primary?"pill-active":""}`}>{busy?busyText:button}</button>
    <Result state={state} platform={platform}/>
  </form>;
}

/** A form with one button that names the post and the platform. */
function PostForm({action,platform,postId,button,busyText}:{action:Action;platform:Channel;postId:string;button:string;busyText:string}){
  const [state,act,busy]=useActionState<PublishState|null,FormData>(action,null);
  return <form action={act}><input type="hidden" name="platform" value={platform}/><input type="hidden" name="postId" value={postId}/><button type="submit" disabled={busy} className="pill mt-4">{busy?busyText:button}</button><Result state={state} platform={platform}/></form>;
}

const Panel=({platform,title,children}:{platform:Channel;title:string;children:React.ReactNode})=><section id={`publish-${platform}`} className="card mt-4 scroll-mt-6 p-5 md:p-7" aria-labelledby={`publish-${platform}-title`}>
  <h2 id={`publish-${platform}-title`} className="text-[16px] font-medium">{title}</h2>{children}
</section>;

export function PublishPanel({platform,postId,versionId,contentHash,window,scheduled,problem,byHand,lastProblem}:{platform:Channel;postId:string;versionId:string;contentHash:string;
  /** When a scheduled post goes out, in words. */
  window:string;
  scheduled:boolean;
  /** Why it can't be scheduled, or null. */
  problem:string|null;
  /** The platforms of this post the app can't send, which still go out by hand. */
  byHand:string|null;
  /** Why the last try posted nothing. */
  lastProblem:string|null}){
  const ids={platform,versionId,contentHash},{name,account,sends}=WORDS[platform];
  return <Panel platform={platform} title={scheduled?`Scheduled for ${name}`:`Publish to ${name}`}>
    {scheduled?<><p className="mt-1 text-sm">{window}. It goes out exactly as you accepted it, {sends}.</p>
        <p className="meta mt-1">A newer version or a Reject stops it.{byHand?` ${byHand} still goes out by hand.`:""}</p>
        <PostForm action={cancelSchedule} platform={platform} postId={postId} button="Cancel schedule" busyText="Canceling…"/></>
      :<><p className="mt-1 text-sm text-muted">Sends exactly the version you accepted to {account}, {sends}.{byHand?` ${byHand} still goes out by hand.`:""}</p>
        {lastProblem&&<p className="mt-3 text-sm text-rust">The last try posted nothing. {lastProblem}</p>}
        {problem?<p className="mt-3 text-sm">It can&apos;t be scheduled: {problem}</p>
          :<><p className="mt-3 text-sm">Goes out <strong className="font-medium">{window}</strong>.</p>
            <PublishForm action={schedulePost} {...ids} button="Schedule it" busyText="Scheduling…" primary/></>}</>}
    <details className="mt-5 border-t border-[var(--line)] pt-4 text-sm"><summary className="cursor-pointer">Post it now instead</summary>
      <p className="mt-2 text-muted">Goes live on {name} right away. The app can&apos;t undo it.</p>
      <PublishForm action={postNow} {...ids} button={`Post to ${name} now`} busyText="Posting, keep this page open…" primary={false}/>
    </details>
  </Panel>;
}

/** Shown when an accepted post can't go out from the app, so the owner knows why there is no button. */
export function PublishBlocked({platform,reason}:{platform:Channel;reason:string}){
  return <Panel platform={platform} title={`Can't go out to ${WORDS[platform].name} from here yet`}><p className="mt-1 text-sm">{reason}</p></Panel>;
}

/** Shown while a try has no recorded result: it is still running, or it never reported back. */
export function PublishUnsettled({platform,postId,startedAt}:{platform:Channel;postId:string;startedAt:string}){
  const {name}=WORDS[platform];
  return <Panel platform={platform} title={`Posting to ${name}, not confirmed yet`}>
    <p className="mt-1 text-sm text-muted">Started {startedAt}. Don&apos;t post it by hand until this is settled. Checking only reads from {name}.</p>
    <PostForm action={checkPublish} platform={platform} postId={postId} button="Check what happened" busyText="Checking…"/>
  </Panel>;
}
