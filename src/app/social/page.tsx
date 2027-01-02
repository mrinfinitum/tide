import Link from "next/link";
import {StatePill} from "@/components/social/post-review";
import {PLATFORMS,PLATFORM_NAMES,type Platform} from "@/lib/social/content";
import {ClipThumb} from "@/components/social/clip-thumb";
import {mediaSrc,thumbSrc} from "@/components/social/previews";
import {socialApiEnabled,socialHref} from "@/lib/social/config";
import {checkContent,formatCentral} from "@/lib/social/rules";
import {listRecentPostIds,loadPosts,publishAttemptsToShow,type AppPlatform,type PostBundle} from "@/lib/social/store";
import {instagramProblem} from "@/lib/social/meta-publish";
import {filesForX} from "@/lib/social/publish";
import {runWindow} from "@/lib/social/publish-times";
import {xReady} from "@/lib/social/x-connection";
import {xProblem} from "@/lib/social/x-publish";
import {SignIn,reviewer} from "./sign-in";

export const dynamic="force-dynamic";
export const metadata={title:"Queue"};

/** Kinds the owner can filter by, and the order tiles are grouped in inside each status. */
const KINDS=[["reel","Reels"],["feed","Posts"],["story","Stories"]] as const;
type Kind=typeof KINDS[number][0];
const KIND_KEYS=KINDS.map(([k])=>k) as Kind[];
const one=(v:string|string[]|undefined)=>Array.isArray(v)?v[0]:v;

const GROUPS:[PostBundle["state"],string][]=[["waiting","Waiting for you"],["changes-requested","Sent back, waiting for a new version"],["approved","Accepted, not posted yet"],["draft","Not sent for review yet"],["published","Posted"],["rejected","Rejected completely"],["withdrawn","Withdrawn by the social-media session"]];

/** The post's first file as a 4:5 thumbnail: the still itself, or the reel's preview clip (its first frame) or still
 *  frame. A file that was never uploaded says so instead of showing a stand-in. */
function Thumb({bundle}:{bundle:PostBundle}){
  const c=bundle.latest.content;
  const first=c.media[0];
  const stored=first&&bundle.media[first.sha256];
  if(!first||!stored)return <div className="grid aspect-[4/5] place-items-center bg-[var(--line)] text-sm text-muted">File not uploaded</div>;
  return <div className="relative aspect-[4/5] overflow-hidden bg-[var(--line)]">
    {stored.preview.mime==="video/mp4"
      ?<ClipThumb src={mediaSrc(first.sha256)} label={first.alt||"Reel"} className="absolute inset-0 size-full object-cover"/>
      // eslint-disable-next-line @next/next/no-img-element -- private draft file served from the database
      :<img src={thumbSrc(first.sha256)} alt={first.alt||"Frame from the reel"} loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover"/>}
    {(c.placement==="reel"||c.media.length>1)&&<span className="mono pointer-events-none absolute left-2 top-2 rounded bg-black/70 px-1.5 py-0.5 text-[11px] text-white">{c.placement==="reel"?"Reel":`${c.media.length} slides`}</span>}
  </div>;
}

/** One post as a tile: its picture first, then the title, the planned time, platforms and version, and its state. */
async function Tile({bundle}:{bundle:PostBundle}){
  const c=bundle.latest.content;
  const problems=checkContent(c).filter((f)=>f.level==="problem").length;
  return <li className="group relative flex flex-col overflow-hidden rounded-[14px] bg-[var(--surface)] shadow-[inset_0_0_0_1px_var(--hairline)]">
    <Thumb bundle={bundle}/>
    <div className="flex flex-1 flex-col gap-2 p-3.5">
      <Link href={await socialHref(`/posts/${bundle.id}`)} className="line-clamp-3 text-[15px] leading-snug font-medium after:absolute after:inset-0 group-hover:underline">{bundle.label}</Link>
      <p className="meta">{formatCentral(c.plannedAt)} · {c.platforms.map((p)=>PLATFORM_NAMES[p]).join(", ")} · v{bundle.latest.number}</p>
      {problems>0&&<p className="text-[13px] font-medium text-rust">{problems} problem{problems===1?"":"s"} flagged</p>}
      <div className="mt-auto pt-1"><StatePill state={bundle.state}/></div>
    </div>
  </li>;
}

export default async function QueuePage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  if(!(await reviewer()))return <SignIn/>;
  if(!socialApiEnabled())return <p className="card p-6 text-sm">The review queue is switched off: SOCIAL_API_TOKEN is not set.</p>;
  const params=await searchParams;
  const platformParam=one(params.platform),kindParam=one(params.kind);
  const platform=PLATFORMS.includes(platformParam as Platform)?platformParam as Platform:null;
  const kind=KIND_KEYS.includes(kindParam as Kind)?kindParam as Kind:null;
  // null: publishing from the app is not set up (its table is missing) or could not be read.
  const [bundles,going]=await Promise.all([listRecentPostIds().then((ids)=>loadPosts(ids)).catch(()=>null),publishAttemptsToShow().catch(()=>null)]);
  if(!bundles)return <p className="card p-6 text-sm" role="alert">The queue could not be loaded right now.</p>;
  // Every filter is a link, so a filtered view can be bookmarked. Counts are of what the other filter leaves.
  const base=await socialHref("/");
  const href=(next:{platform?:Platform|null;kind?:Kind|null})=>{
    const q=new URLSearchParams();
    const pf=next.platform===undefined?platform:next.platform,kd=next.kind===undefined?kind:next.kind;
    if(pf)q.set("platform",pf);if(kd)q.set("kind",kd);
    return q.size?`${base}?${q}`:base;
  };
  // Set when an Accept sent the owner back here. Said only if the post really stands as accepted.
  const acceptedId=one(params.accepted);
  const justAccepted=acceptedId?bundles.find((b)=>b.id===acceptedId&&b.state==="approved"):undefined;
  const onX=await xReady();
  const canPublish:AppPlatform[]=going&&justAccepted?[
    ...(!instagramProblem(justAccepted.latest.content,(sha)=>justAccepted.media[sha]?.exact===true)?["instagram" as const]:[]),
    ...(onX&&!xProblem(justAccepted.latest.content,await filesForX(justAccepted,justAccepted.latest))?["x" as const]:[])]:[];
  // The same after a post was sent back or rejected completely.
  const justDecided=([["returned","changes-requested"],["dropped","rejected"]] as const).flatMap(([key,state])=>bundles.filter((b)=>b.id===one(params[key])&&b.state===state))[0];
  // A scheduled post whose version was replaced, rejected or withdrawn since. The timer stops it.
  const stopped=(a:{postId:string;versionId:string})=>{const b=bundles.find((x)=>x.id===a.postId);return Boolean(b&&(b.latest.id!==a.versionId||b.state!=="approved"));};
  const onPlatform=(b:PostBundle,p:Platform|null)=>!p||b.latest.content.platforms.includes(p);
  const ofKind=(b:PostBundle,k:Kind|null)=>!k||b.latest.content.placement===k;
  const shown=bundles.filter((b)=>onPlatform(b,platform)&&ofKind(b,kind));
  const chip=(label:string,to:string,active:boolean,count:number)=><Link key={label} href={to} aria-current={active?"page":undefined} className={`pill pill-sm ${active?"pill-active":""}`}>{label} <span className="opacity-60">{count}</span></Link>;
  return <>
    <h1 className="text-[26px] font-light">Post queue</h1>
    <p className="mt-1 text-sm text-muted">Open posts and everything from the last 14 days, by planned time (US Central).</p>
    {justAccepted&&<p role="status" className="card mt-4 p-4 text-sm md:px-6">Accepted v{justAccepted.latest.number}: {justAccepted.label}. <a href="#group-approved" className="text-link">See accepted posts ↓</a>{canPublish[0]&&<> · <Link href={`${await socialHref(`/posts/${justAccepted.id}`)}#publish-${canPublish[0]}`} className="text-link">Schedule it for {canPublish.map((p)=>PLATFORM_NAMES[p]).join(" and ")} →</Link></>}</p>}
    {justDecided&&<p role="status" className="card mt-4 p-4 text-sm md:px-6">{justDecided.state==="rejected"?`Rejected completely, and won't be posted: ${justDecided.label}.`:`Sent back v${justDecided.latest.number} with your changes: ${justDecided.label}.`} <a href={`#group-${justDecided.state}`} className="text-link">{justDecided.state==="rejected"?"See rejected posts ↓":"See posts sent back ↓"}</a></p>}
    {going&&going.length>0&&<section className="card mt-4 p-4 md:px-6" aria-labelledby="going-out">
      <h2 id="going-out" className="eyebrow">Going out from this app</h2>
      <ul className="mt-2 divide-y divide-[var(--line)] text-sm">{await Promise.all(going.map(async(a)=><li key={a.id} className="py-2">
        <Link href={`${await socialHref(`/posts/${a.postId}`)}#publish-${a.platform}`} className="text-link">{a.label}</Link> <span className="meta">{PLATFORM_NAMES[a.platform]}</span>
        <span className={`block ${a.state==="failed"?"text-rust":"text-muted"}`}>{a.state==="scheduled"?stopped(a)?"Won't go out: the version you scheduled is no longer accepted.":`Scheduled: ${runWindow(a.runAt)}`:a.state==="started"?"Posting now, or its result is not known yet. Open it to check.":`Not posted. ${a.detail??""}`}</span>
      </li>))}</ul>
    </section>}
    <div className="card mt-4 grid gap-3 p-4 md:px-6">
      <div className="grid gap-2 sm:grid-cols-[6rem_1fr] sm:items-baseline"><p className="meta">Platform</p><nav aria-label="Platform" className="flex flex-wrap gap-1.5">
        {chip("All",href({platform:null}),!platform,bundles.filter((b)=>ofKind(b,kind)).length)}
        {PLATFORMS.map((p)=>chip(PLATFORM_NAMES[p],href({platform:p}),platform===p,bundles.filter((b)=>onPlatform(b,p)&&ofKind(b,kind)).length))}
      </nav></div>
      <div className="grid gap-2 sm:grid-cols-[6rem_1fr] sm:items-baseline"><p className="meta">Kind</p><nav aria-label="Kind" className="flex flex-wrap gap-1.5">
        {chip("All",href({kind:null}),!kind,bundles.filter((b)=>onPlatform(b,platform)).length)}
        {KINDS.filter(([k])=>k!=="story"||bundles.some((b)=>ofKind(b,"story"))).map(([k,label])=>chip(label,href({kind:k}),kind===k,bundles.filter((b)=>onPlatform(b,platform)&&ofKind(b,k)).length))}
      </nav></div>
    </div>
    {bundles.length===0&&<p className="card mt-6 p-6 text-muted">Nothing in the queue yet.</p>}
    {bundles.length>0&&shown.length===0&&<p className="card mt-4 p-6 text-muted">Nothing matches these filters. <Link href={base} className="text-link">Show everything</Link></p>}
    {GROUPS.map(([state,title])=>{
      const rows=shown.filter((b)=>b.state===state);
      if(!rows.length)return null;
      // Inside each status, tiles are grouped by kind: reels, then posts, then stories.
      const kinds=KINDS.map(([k,label])=>[k,label,rows.filter((b)=>b.latest.content.placement===k)] as const).filter(([,,list])=>list.length>0);
      return <section key={state} className="card mt-4 p-5 md:p-7" aria-labelledby={`group-${state}`}>
        <div className="flex items-baseline justify-between"><h2 id={`group-${state}`} className="eyebrow">{title}</h2><span className="meta">{rows.length}</span></div>
        {kinds.map(([k,label,list])=><div key={k} className="mt-5">
          {kinds.length>1&&<h3 className="meta mb-2">{label} · {list.length}</h3>}
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">{list.map((b)=><Tile key={b.id} bundle={b}/>)}</ul>
        </div>)}
      </section>;
    })}
  </>;
}
