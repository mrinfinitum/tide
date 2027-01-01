import Link from "next/link";
import {mediaSrc} from "@/components/social/previews";
import {PLATFORMS,PLATFORM_NAMES,type Platform} from "@/lib/social/content";
import {socialApiEnabled,socialHref} from "@/lib/social/config";
import {KIND_NAMES,centralDate,groupByDay,summarize,type PostedRecord} from "@/lib/social/posted";
import {CENTRAL_TIME_ZONE} from "@/lib/social/rules";
import {listPosted,mediaBySha,type StoredMedia} from "@/lib/social/store";
import {SignIn,reviewer} from "../sign-in";

export const dynamic="force-dynamic";
export const metadata={title:"Posted"};

const SERIES_NAMES={"2045":"2045",news:"News",other:"Other"} as const;
const dayLabel=(date:string)=>new Intl.DateTimeFormat("en-US",{weekday:"short",month:"short",day:"numeric",year:"numeric",timeZone:"UTC"}).format(new Date(`${date}T12:00:00Z`));
const timeLabel=(iso:string)=>new Intl.DateTimeFormat("en-US",{hour:"numeric",minute:"2-digit",timeZone:CENTRAL_TIME_ZONE}).format(new Date(iso));

function Thumb({record,media}:{record:PostedRecord;media:Map<string,StoredMedia>}){
  const stored=record.mediaSha256?media.get(record.mediaSha256):undefined;
  if(!stored)return null;
  const ratio=`${stored.width} / ${stored.height}`;
  const className="block w-full rounded-md bg-[var(--line)] object-cover";
  if(stored.preview.mime==="video/mp4")return <video src={mediaSrc(stored.sha256)} muted playsInline preload="metadata" className={className} style={{aspectRatio:ratio}} aria-hidden/>;
  // eslint-disable-next-line @next/next/no-img-element -- private file served from the database
  return <img src={mediaSrc(stored.sha256)} alt="" loading="lazy" className={className} style={{aspectRatio:ratio}}/>;
}

function Card({record,media,showPlatform}:{record:PostedRecord;media:Map<string,StoredMedia>;showPlatform:boolean}){
  const removed=Boolean(record.removedAt);
  const details=[
    showPlatform?PLATFORM_NAMES[record.platform]:null,
    record.postedAt?timeLabel(record.postedAt):null,
    KIND_NAMES[record.kind],
    record.series?SERIES_NAMES[record.series]:null,
    record.aiLabel?"AI label":null,
  ].filter(Boolean);
  return <li className={`rounded-lg border border-[var(--line)] p-2.5 ${removed?"opacity-55":""}`}>
    <Thumb record={record} media={media}/>
    <a href={record.url} target="_blank" rel="noreferrer noopener" className={`block text-[14px] font-medium leading-snug underline-offset-2 hover:underline ${record.mediaSha256?"mt-2":""}`}>
      {record.label}<span className="sr-only"> (opens {PLATFORM_NAMES[record.platform]})</span>
    </a>
    <p className="meta mt-1">{details.join(" · ")}</p>
    {removed&&<p className="mt-1 text-[12px] text-rust">Removed {centralDate(record.removedAt!)}</p>}
    {record.source==="app"&&<p className="mt-1 text-[12px] text-muted">Approved in this app</p>}
  </li>;
}

export default async function PostedPage({searchParams}:PageProps<"/social/posted">){
  if(!(await reviewer()))return <SignIn/>;
  if(!socialApiEnabled())return <p className="card p-6 text-sm">The review app is switched off: SOCIAL_API_TOKEN is not set.</p>;
  const params=await searchParams;
  const platformParam=typeof params.platform==="string"?params.platform:"";
  const only=(PLATFORMS as readonly string[]).includes(platformParam)?platformParam as Platform:null;
  const showRemoved=params.removed==="1";
  const all=await listPosted().catch(()=>null);
  if(!all)return <p className="card p-6 text-sm" role="alert">The posted list could not be loaded right now.</p>;
  const today=centralDate(new Date().toISOString());
  const summary=summarize(all,today);
  const shown=all.filter((r)=>(!only||r.platform===only)&&(showRemoved||!r.removedAt));
  const days=groupByDay(shown);
  const media=await mediaBySha(shown.flatMap((r)=>r.mediaSha256?[r.mediaSha256]:[]));
  const columns=only?[only]:[...PLATFORMS];
  const href=async(next:{platform?:Platform|null;removed?:boolean})=>{
    const q=new URLSearchParams();
    const p=next.platform===undefined?only:next.platform;
    if(p)q.set("platform",p);
    if(next.removed??showRemoved)q.set("removed","1");
    return `${await socialHref("/posted")}${q.size?`?${q}`:""}`;
  };
  const removedCount=summary.reduce((n,s)=>n+s.removed,0);

  return <>
    <h1 className="text-[26px] font-light">Posted</h1>
    <p className="mt-1 text-sm text-muted">Everything Frontier Drift has posted, newest first, by US Central date. Links open the live post.</p>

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
    </nav>

    {days.length===0&&<p className="card mt-5 p-6 text-muted">Nothing recorded yet. Posts appear here once the social-media session imports past posts or reports new ones.</p>}

    {days.length>0&&<div className={`mt-5 hidden gap-3 px-1 md:grid ${only?"md:grid-cols-[8rem_1fr]":"md:grid-cols-[8rem_repeat(4,minmax(0,1fr))]"}`} aria-hidden>
      <span/>{columns.map((p)=><span key={p} className="eyebrow">{PLATFORM_NAMES[p]}</span>)}
    </div>}
    <ol className="mt-2 space-y-3">
      {days.map((d)=><li key={d.date} className={`card grid gap-3 p-4 ${only?"md:grid-cols-[8rem_1fr]":"md:grid-cols-[8rem_repeat(4,minmax(0,1fr))]"}`}>
        <h2 className="text-[14px] font-medium">{dayLabel(d.date)}<span className="meta block font-normal">{d.count} post{d.count===1?"":"s"}</span></h2>
        {columns.map((p)=><div key={p} className={d.byPlatform[p].length?"":"hidden md:block"}>
          {d.byPlatform[p].length>0
            ?<ul className={`grid gap-2 ${only?"sm:grid-cols-2 lg:grid-cols-4":""}`} aria-label={`${PLATFORM_NAMES[p]}, ${dayLabel(d.date)}`}>{d.byPlatform[p].map((r)=><Card key={r.id} record={r} media={media} showPlatform={!only}/>)}</ul>
            :<span className="meta hidden md:block" aria-hidden>·</span>}
        </div>)}
      </li>)}
    </ol>
  </>;
}
