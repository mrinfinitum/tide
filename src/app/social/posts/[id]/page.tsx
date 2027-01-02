import {notFound} from "next/navigation";
import {PublishBlocked,PublishPanel,PublishUnsettled} from "@/components/social/publish-panel";
import {PostReview} from "@/components/social/post-review";
import {UUID} from "@/lib/social/api";
import {metaToken} from "@/lib/social/config";
import {PLATFORM_NAMES} from "@/lib/social/content";
import {instagramProblem} from "@/lib/social/meta-publish";
import {filesForX} from "@/lib/social/publish";
import {runWindow,scheduleProblem} from "@/lib/social/publish-times";
import {formatCentral} from "@/lib/social/rules";
import {currentDecision,isApproved} from "@/lib/social/status";
import {latestPublishAttempt,loadPosts,type AppPlatform,type PostBundle} from "@/lib/social/store";
import {xReady} from "@/lib/social/x-connection";
import {xProblem} from "@/lib/social/x-publish";
import {SignIn,reviewer} from "../../sign-in";

export const dynamic="force-dynamic";
// Long enough for "Post now", which waits for Instagram to fetch a picture, or for X to get a video ready.
export const maxDuration=300;
export const metadata={title:"Post"};

/** Each connected platform the app can post to, with why this version can't go out there, or null when it can. */
type Channels=Partial<Record<AppPlatform,string|null>>;
async function channels(bundle:PostBundle):Promise<Channels>{
  const {content}=bundle.latest;
  return {
    ...(metaToken()?{instagram:instagramProblem(content,(sha)=>bundle.media[sha]?.exact===true)}:{}),
    ...(await xReady()?{x:xProblem(content,await filesForX(bundle,bundle.latest))}:{}),
  };
}

/** Scheduling and Post now for an accepted post on one platform, or where its last try stands. Nothing when neither applies. */
async function Publish({bundle,platform,all}:{bundle:PostBundle;platform:AppPlatform;all:Channels}){
  const v=bundle.latest,name=PLATFORM_NAMES[platform],blocked=all[platform];
  if(blocked===undefined)return null;
  // undefined: the tries could not be read, so publishing is not offered.
  const attempt=await latestPublishAttempt(bundle.id,platform).catch(()=>undefined);
  if(attempt===undefined)return null;
  if(attempt?.state==="started")return <PublishUnsettled platform={platform} postId={bundle.id} startedAt={formatCentral(attempt.startedAt??attempt.runAt)}/>;
  if(attempt?.state==="published"){
    const url=bundle.publications.find((p)=>p.platform===platform&&p.versionId===attempt.versionId)?.url;
    return <section id={`publish-${platform}`} className="card mt-4 p-5 md:p-7" aria-label={`${name}, published`} role="status"><p className="text-sm">This app posted it to {name} {formatCentral(attempt.startedAt??attempt.runAt)}.{attempt.detail?` ${attempt.detail}`:""}{url&&<> <a href={url} target="_blank" rel="noreferrer noopener" className="text-link">Open it on {name}</a></>}</p></section>;
  }
  if(!v.content.platforms.includes(platform)||!isApproved(v,bundle.versions,bundle.decisions,bundle.withdrawals)||bundle.publications.some((p)=>p.platform===platform))return null;
  // X says why, since the usual reasons (a video not uploaded, a link) can be fixed. Instagram's reels always go by hand.
  if(blocked)return platform==="x"?<PublishBlocked platform={platform} reason={blocked}/>:null;
  const byHand=v.content.platforms.filter((p)=>p!==platform&&all[p as AppPlatform]!==null&&!bundle.publications.some((x)=>x.platform===p)).map((p)=>PLATFORM_NAMES[p]).join(" and ");
  const scheduled=attempt?.state==="scheduled"&&attempt.versionId===v.id;
  // The key starts the forms afresh when the post is scheduled or canceled, so an old message doesn't linger.
  return <PublishPanel key={scheduled?"scheduled":"open"} platform={platform} postId={bundle.id} versionId={v.id} contentHash={v.contentHash} window={runWindow(v.content.plannedAt)} scheduled={scheduled}
    problem={scheduleProblem(v.content.plannedAt)} byHand={byHand||null} lastProblem={attempt?.state==="failed"?attempt.detail:null}/>;
}

/** One post: its newest version to review, then the full record of versions, decisions and posting reports. */
export default async function PostPage({params}:PageProps<"/social/posts/[id]">){
  if(!(await reviewer()))return <SignIn/>;
  const {id}=await params;
  if(!UUID.test(id))notFound();
  const [bundle]=await loadPosts([id]);
  if(!bundle)notFound();
  const history=[...bundle.versions].reverse();
  const all=await channels(bundle);
  return <>
    <PostReview bundle={bundle} version={bundle.latest}/>
    <Publish bundle={bundle} platform="instagram" all={all}/>
    <Publish bundle={bundle} platform="x" all={all}/>
    <section className="card mt-4 p-5 md:p-7" aria-labelledby="history">
      <h2 id="history" className="eyebrow">Record</h2>
      <ol className="mt-3 divide-y divide-[var(--line)]">
        {history.map((v)=>{
          const decisions=bundle.decisions.filter((d)=>d.versionId===v.id);
          const posted=bundle.publications.filter((p)=>p.versionId===v.id);
          return <li key={v.id} className="py-3 text-sm leading-6">
            <p><strong className="font-medium">v{v.number}</strong> added {formatCentral(v.createdAt)} · <span className="mono text-[12px]">{v.contentHash.slice(0,12)}</span>
              {bundle.sentVersionIds.has(v.id)?" · sent for review":""}{currentDecision(v,bundle.decisions)?.decision==="accept"&&v.id===bundle.latest.id?" · approved now":""}</p>
            {decisions.map((d)=><p key={d.decidedAt} className="text-muted">{d.decision==="accept"?"Accepted":d.decision==="drop"?"Rejected completely":"Sent back"} {formatCentral(d.decidedAt)} by account {d.decidedBy.slice(0,8)}{d.changeRequest?`: “${d.changeRequest}”`:""}</p>)}
            {posted.map((p)=><p key={`${p.platform}-${p.reportedAt}`} className="text-muted">Posted on {PLATFORM_NAMES[p.platform as keyof typeof PLATFORM_NAMES]??p.platform} {formatCentral(p.reportedAt)}{p.url&&<> · <a href={p.url} target="_blank" rel="noreferrer noopener" className="underline underline-offset-2">link</a></>}</p>)}
          </li>;
        })}
      </ol>
    </section>
  </>;
}
