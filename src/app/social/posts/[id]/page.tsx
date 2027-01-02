import {notFound} from "next/navigation";
import {PostNow,PostNowUnsettled} from "@/components/social/post-now";
import {PostReview} from "@/components/social/post-review";
import {UUID} from "@/lib/social/api";
import {metaToken} from "@/lib/social/config";
import {PLATFORM_NAMES} from "@/lib/social/content";
import {instagramProblem} from "@/lib/social/meta-publish";
import {formatCentral} from "@/lib/social/rules";
import {currentDecision} from "@/lib/social/status";
import {latestPublishAttempt,loadPosts,type PostBundle} from "@/lib/social/store";
import {SignIn,reviewer} from "../../sign-in";

export const dynamic="force-dynamic";
// Long enough for "Post now", which waits for Instagram to fetch the picture.
export const maxDuration=120;
export const metadata={title:"Post"};

/** "Post now" for an accepted Instagram picture, or what its last try is waiting for. Nothing when it can't apply. */
async function PostNowPanel({bundle}:{bundle:PostBundle}){
  const v=bundle.latest;
  if(!metaToken())return null;
  // undefined: the tries could not be read, so posting is not offered.
  const attempt=await latestPublishAttempt(bundle.id).catch(()=>undefined);
  if(attempt===undefined)return null;
  if(attempt?.state==="started")return <PostNowUnsettled postId={bundle.id} startedAt={formatCentral(attempt.startedAt)}/>;
  if(attempt?.state==="published"){
    const url=bundle.publications.find((p)=>p.platform==="instagram"&&p.versionId===attempt.versionId)?.url;
    return <section className="card mt-4 p-5 md:p-7" aria-label="Post now" role="status"><p className="text-sm">Posted to Instagram with Post now, {formatCentral(attempt.startedAt)}.{attempt.detail?` ${attempt.detail}`:""}{url&&<> <a href={url} target="_blank" rel="noreferrer noopener" className="text-link">Open it on Instagram</a></>}</p></section>;
  }
  if(currentDecision(v,bundle.decisions)?.decision!=="accept"||bundle.state==="withdrawn"||bundle.publications.some((p)=>p.platform==="instagram"))return null;
  if(instagramProblem(v.content,(sha)=>bundle.media[sha]?.exact===true))return null;
  const byHand=v.content.platforms.filter((p)=>p!=="instagram"&&!bundle.publications.some((x)=>x.platform===p)).map((p)=>PLATFORM_NAMES[p]).join(" and ");
  return <PostNow versionId={v.id} contentHash={v.contentHash} byHand={byHand||null} lastProblem={attempt?.state==="failed"?attempt.detail:null} plannedFor={new Date(v.content.plannedAt)>new Date()?formatCentral(v.content.plannedAt):null}/>;
}

/** One post: its newest version to review, then the full record of versions, decisions and posting reports. */
export default async function PostPage({params}:PageProps<"/social/posts/[id]">){
  if(!(await reviewer()))return <SignIn/>;
  const {id}=await params;
  if(!UUID.test(id))notFound();
  const [bundle]=await loadPosts([id]);
  if(!bundle)notFound();
  const history=[...bundle.versions].reverse();
  return <>
    <PostReview bundle={bundle} version={bundle.latest}/>
    <PostNowPanel bundle={bundle}/>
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
