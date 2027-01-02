import {notFound} from "next/navigation";
import {PostReview} from "@/components/social/post-review";
import {UUID} from "@/lib/social/api";
import {PLATFORM_NAMES} from "@/lib/social/content";
import {formatCentral} from "@/lib/social/rules";
import {currentDecision} from "@/lib/social/status";
import {loadPosts} from "@/lib/social/store";
import {SignIn,reviewer} from "../../sign-in";

export const dynamic="force-dynamic";
export const metadata={title:"Post"};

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
