import Link from "next/link";
import {StatePill} from "@/components/social/post-review";
import {PLATFORM_NAMES} from "@/lib/social/content";
import {socialApiEnabled,socialHref} from "@/lib/social/config";
import {checkContent,formatCentral} from "@/lib/social/rules";
import {listRecentPostIds,loadPosts,type PostBundle} from "@/lib/social/store";
import {SignIn,reviewer} from "./sign-in";

export const dynamic="force-dynamic";
export const metadata={title:"Queue"};

const GROUPS:[PostBundle["state"],string][]=[["waiting","Waiting for you"],["changes-requested","Sent back, waiting for a new version"],["approved","Approved, not posted yet"],["draft","Not sent for review yet"],["published","Posted"]];

async function Row({bundle}:{bundle:PostBundle}){
  const c=bundle.latest.content;
  const problems=checkContent(c).filter((f)=>f.level==="problem").length;
  return <li className="grid gap-2 py-4 sm:grid-cols-[1fr_auto] sm:items-center">
    <div className="min-w-0">
      <Link href={await socialHref(`/posts/${bundle.id}`)} className="text-[16px] font-medium underline-offset-2 hover:underline">{bundle.label}</Link>
      <p className="meta mt-1">{formatCentral(c.plannedAt)} · {c.platforms.map((p)=>PLATFORM_NAMES[p]).join(", ")} · v{bundle.latest.number}{problems?` · ${problems} problem${problems===1?"":"s"} flagged`:""}</p>
    </div>
    <StatePill state={bundle.state}/>
  </li>;
}

export default async function QueuePage(){
  if(!(await reviewer()))return <SignIn/>;
  if(!socialApiEnabled())return <p className="card p-6 text-sm">The review queue is switched off: SOCIAL_API_TOKEN is not set.</p>;
  const bundles=await loadPosts(await listRecentPostIds()).catch(()=>null);
  if(!bundles)return <p className="card p-6 text-sm" role="alert">The queue could not be loaded right now.</p>;
  return <>
    <h1 className="text-[26px] font-light">Post queue</h1>
    <p className="mt-1 text-sm text-muted">Open posts and everything from the last 14 days, by planned time (US Central).</p>
    {bundles.length===0&&<p className="card mt-6 p-6 text-muted">Nothing in the queue yet.</p>}
    {GROUPS.map(([state,title])=>{
      const rows=bundles.filter((b)=>b.state===state);
      if(!rows.length)return null;
      return <section key={state} className="card mt-4 p-5 md:p-7" aria-labelledby={`group-${state}`}>
        <div className="flex items-baseline justify-between"><h2 id={`group-${state}`} className="eyebrow">{title}</h2><span className="meta">{rows.length}</span></div>
        <ul className="mt-2 divide-y divide-[var(--line)]">{rows.map((b)=><Row key={b.id} bundle={b}/>)}</ul>
      </section>;
    })}
  </>;
}
