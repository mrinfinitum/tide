import Link from "next/link";
import {DeletePost,DeleteRequested} from "@/components/social/delete-post";
import {ClipThumb} from "@/components/social/clip-thumb";
import {mediaSrc,thumbSrc} from "@/components/social/previews";
import {PLATFORMS,PLATFORM_NAMES,type Platform} from "@/lib/social/content";
import {metaToken,socialApiEnabled,socialHref} from "@/lib/social/config";
import {KIND_NAMES,centralDate,groupByDay,summarize,type PostedRecord} from "@/lib/social/posted";
import {canDeleteInstagram} from "@/lib/social/meta-delete";
import {CENTRAL_TIME_ZONE,formatCentral} from "@/lib/social/rules";
import {listPosted,mediaBySha,openTakedowns,type StoredMedia,type Takedown} from "@/lib/social/store";
import {SignIn,reviewer} from "../sign-in";

export const dynamic="force-dynamic";
// Long enough for Delete, which asks Instagram to find the post and then to delete it.
export const maxDuration=90;
export const metadata={title:"Live posts"};

/** What Delete can do. takedowns null: the table is missing or unreadable, so Delete isn't offered. */
interface Deleting{takedowns:Map<string,Takedown>|null;instagramNow:boolean}

const SERIES_NAMES={"2045":"2045",news:"News",other:"Other"} as const;
const dayLabel=(date:string)=>new Intl.DateTimeFormat("en-US",{weekday:"short",month:"short",day:"numeric",year:"numeric",timeZone:"UTC"}).format(new Date(`${date}T12:00:00Z`));
const timeLabel=(iso:string)=>new Intl.DateTimeFormat("en-US",{hour:"numeric",minute:"2-digit",timeZone:CENTRAL_TIME_ZONE}).format(new Date(iso));

const SHORT:Record<Platform,string>={instagram:"IG",x:"X",facebook:"FB",youtube:"YT"};

function Picture({stored,className}:{stored:StoredMedia;className:string}){
  if(stored.preview.mime==="video/mp4")return <ClipThumb src={mediaSrc(stored.sha256)} className={className}/>;
  // eslint-disable-next-line @next/next/no-img-element -- private file served from the database
  return <img src={thumbSrc(stored.sha256)} alt="" loading="lazy" decoding="async" className={className}/>;
}

function Card({record,media,showPlatform,deleting}:{record:PostedRecord;media:Map<string,StoredMedia>;showPlatform:boolean;deleting:Deleting}){
  const removed=Boolean(record.removedAt);
  const asked=deleting.takedowns?.get(record.id);
  const stored=record.mediaSha256?media.get(record.mediaSha256):undefined;
  const details=[
    showPlatform?PLATFORM_NAMES[record.platform]:null,
    record.postedAt?timeLabel(record.postedAt):null,
    KIND_NAMES[record.kind],
    record.series?SERIES_NAMES[record.series]:null,
    record.aiLabel?"AI label":null,
  ].filter(Boolean);
  return <li className={`flex gap-2.5 rounded-lg border border-[var(--line)] p-2.5 ${removed?"opacity-55":""}`}>
    {stored&&<Picture stored={stored} className="aspect-[4/5] w-12 shrink-0 rounded bg-[var(--line)] object-cover"/>}
    <div className="min-w-0">
      <a href={record.url} target="_blank" rel="noreferrer noopener" className="block text-[14px] font-medium leading-snug underline-offset-2 hover:underline">
        {record.label}<span className="sr-only"> (opens {PLATFORM_NAMES[record.platform]})</span>
      </a>
      <p className="meta mt-1">{details.join(" · ")}</p>
      {removed&&<p className="mt-1 text-[12px] text-rust">Removed {centralDate(record.removedAt!)}</p>}
      {record.source==="app"&&<p className="mt-1 text-[12px] text-muted">Approved in this app</p>}
      {!removed&&deleting.takedowns&&(asked?<DeleteRequested postedId={record.id} when={formatCentral(asked.requestedAt)} detail={asked.detail}/>
        :<DeletePost postedId={record.id} label={record.label} platform={PLATFORM_NAMES[record.platform]} instant={record.platform==="instagram"&&deleting.instagramNow}/>)}
    </div>
  </li>;
}

/** One square-cornered 4:5 tile, the way a profile grid shows it. Text-only posts show their title instead of a picture. */
function Tile({record,media,showPlatform}:{record:PostedRecord;media:Map<string,StoredMedia>;showPlatform:boolean}){
  const stored=record.mediaSha256?media.get(record.mediaSha256):undefined;
  const removed=Boolean(record.removedAt);
  const when=`${dayLabel(record.postedOn)}${record.postedAt?`, ${timeLabel(record.postedAt)}`:""}`;
  return <li className={removed?"opacity-45":""}>
    <a href={record.url} target="_blank" rel="noreferrer noopener" className="group relative block aspect-[4/5] overflow-hidden bg-[var(--line)]"
      title={`${record.label} · ${PLATFORM_NAMES[record.platform]} · ${when}${removed?" · removed":""}`}>
      {stored
        ?<Picture stored={stored} className="h-full w-full object-cover transition-opacity group-hover:opacity-85"/>
        :<span className="flex h-full items-center p-3 text-[13px] leading-snug text-muted">{record.label}</span>}
      {showPlatform&&<span className="absolute left-1.5 top-1.5 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white">{SHORT[record.platform]}</span>}
      {(record.kind==="reel"||record.kind==="short")&&<span className="absolute right-1.5 top-1.5 rounded bg-black/60 px-1.5 py-0.5 text-[10px] text-white" aria-hidden>▶</span>}
      <span className="sr-only">{record.label}, {PLATFORM_NAMES[record.platform]}, {when}{removed?", removed":""} (opens the post)</span>
    </a>
  </li>;
}

export default async function PostedPage({searchParams}:PageProps<"/social/posted">){
  if(!(await reviewer()))return <SignIn/>;
  if(!socialApiEnabled())return <p className="card p-6 text-sm">The review app is switched off: SOCIAL_API_TOKEN is not set.</p>;
  const params=await searchParams;
  const platformParam=typeof params.platform==="string"?params.platform:"";
  const only=(PLATFORMS as readonly string[]).includes(platformParam)?platformParam as Platform:null;
  const showRemoved=params.removed==="1";
  const grid=params.view==="grid";
  const token=metaToken();
  const [all,open,instagramNow]=await Promise.all([listPosted().catch(()=>null),openTakedowns().catch(()=>null),token?canDeleteInstagram({token}):false]);
  const deleting:Deleting={takedowns:open&&new Map(open.map((t)=>[t.postedId,t])),instagramNow};
  if(!all)return <p className="card p-6 text-sm" role="alert">The posted list could not be loaded right now.</p>;
  const today=centralDate(new Date().toISOString());
  const summary=summarize(all,today);
  const shown=all.filter((r)=>(!only||r.platform===only)&&(showRemoved||!r.removedAt));
  const days=groupByDay(shown);
  const media=await mediaBySha(shown.flatMap((r)=>r.mediaSha256?[r.mediaSha256]:[]));
  const columns=only?[only]:[...PLATFORMS];
  const href=async(next:{platform?:Platform|null;removed?:boolean;grid?:boolean})=>{
    const q=new URLSearchParams();
    const p=next.platform===undefined?only:next.platform;
    if(next.grid??grid)q.set("view","grid");
    if(p)q.set("platform",p);
    if(next.removed??showRemoved)q.set("removed","1");
    return `${await socialHref("/posted")}${q.size?`?${q}`:""}`;
  };
  const removedCount=summary.reduce((n,s)=>n+s.removed,0);

  return <>
    <h1 className="text-[26px] font-light">Live posts</h1>
    <p className="mt-1 text-sm text-muted">Everything live on Frontier Drift&apos;s accounts, newest first, by US Central date. Links open the post.{deleting.takedowns&&!grid?" Delete takes one down.":""}{deleting.takedowns&&grid?" To delete one, switch to By day.":""}</p>

    <ul className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Posts per platform">
      {summary.map((s)=><li key={s.platform} className="card p-4">
        <p className="eyebrow">{PLATFORM_NAMES[s.platform]}</p>
        <p className="mt-1 text-[28px] font-light leading-none">{s.live}</p>
        <p className="meta mt-2">{s.last7} in the last 7 days{s.latest?` · latest ${dayLabel(s.latest)}`:""}</p>
        {s.removed>0&&<p className="meta mt-0.5">{s.removed} removed</p>}
      </li>)}
    </ul>

    <nav className="mt-5 flex flex-wrap items-center gap-2" aria-label="Filter">
      <Link href={await href({platform:null})} className={`pill pill-sm ${!only?"pill-active":""}`} aria-current={!only?"page":undefined}>All platforms</Link>
      {await Promise.all(PLATFORMS.map(async(p)=><Link key={p} href={await href({platform:p})} className={`pill pill-sm ${only===p?"pill-active":""}`} aria-current={only===p?"page":undefined}>{PLATFORM_NAMES[p]}</Link>))}
      {removedCount>0&&<Link href={await href({removed:!showRemoved})} className="text-link ml-2 text-sm">{showRemoved?"Hide removed posts":`Show ${removedCount} removed`}</Link>}
      <span className="ml-auto flex gap-1" role="group" aria-label="View">
        <Link href={await href({grid:false})} className={`pill pill-sm ${!grid?"pill-active":""}`} aria-current={!grid?"page":undefined}>By day</Link>
        <Link href={await href({grid:true})} className={`pill pill-sm ${grid?"pill-active":""}`} aria-current={grid?"page":undefined}>Grid</Link>
      </span>
    </nav>

    {days.length===0&&<p className="card mt-5 p-6 text-muted">Nothing recorded yet. Posts appear here once the social-media session imports past posts or reports new ones.</p>}

    {grid&&shown.length>0&&<>
      <p className="meta mt-4">Newest first{only?", three across like the profile":". Pick one platform to see it three across, like its profile"}. Hover a picture for its title and date.</p>
      {/* One platform: three across, like its profile grid. All platforms: as many as fit. */}
      <ul className={`mt-2 grid gap-1 ${only?"max-w-2xl grid-cols-3":"grid-cols-3 sm:grid-cols-4 lg:grid-cols-6"}`} aria-label="Posts, newest first">
        {shown.map((r)=><Tile key={r.id} record={r} media={media} showPlatform={!only}/>)}
      </ul>
    </>}

    {!grid&&days.length>0&&<div className={`mt-5 hidden gap-3 px-1 md:grid ${only?"md:grid-cols-[8rem_1fr]":"md:grid-cols-[8rem_repeat(4,minmax(0,1fr))]"}`} aria-hidden>
      <span/>{columns.map((p)=><span key={p} className="eyebrow">{PLATFORM_NAMES[p]}</span>)}
    </div>}
    {!grid&&<ol className="mt-2 space-y-3">
      {days.map((d)=><li key={d.date} className={`card grid gap-3 p-4 ${only?"md:grid-cols-[8rem_1fr]":"md:grid-cols-[8rem_repeat(4,minmax(0,1fr))]"}`}>
        <h2 className="text-[14px] font-medium">{dayLabel(d.date)}<span className="meta block font-normal">{d.count} post{d.count===1?"":"s"}</span></h2>
        {columns.map((p)=><div key={p} className={d.byPlatform[p].length?"":"hidden md:block"}>
          {d.byPlatform[p].length>0
            ?<ul className={`grid gap-2 ${only?"sm:grid-cols-2 lg:grid-cols-4":""}`} aria-label={`${PLATFORM_NAMES[p]}, ${dayLabel(d.date)}`}>{d.byPlatform[p].map((r)=><Card key={r.id} record={r} media={media} showPlatform={!only} deleting={deleting}/>)}</ul>
            :<span className="meta hidden md:block" aria-hidden>·</span>}
        </div>)}
      </li>)}
    </ol>}
  </>;
}
