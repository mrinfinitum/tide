import Image from "next/image";
import Link from "next/link";
import type {NewsDeskRow} from "@/lib/data/repositories/news";
import {deskQuery,maxSeverity,type DeskFilters} from "@/lib/threat/news-desk";
import {CATEGORY_DEFINITIONS,DOMAIN_LABELS,NEWS_DOMAINS,SEVERITY_LABELS,SOURCE_KIND_LABELS,STAGE_LABELS,THREAT_CATEGORIES,isThreatCategory,type NewsDomain} from "@/lib/threat/taxonomy";
import {relativeTime,severityClass} from "@/components/threat/format";
import {splitHeadline,summaryEchoesHeadline} from "@/lib/headline";
import {displayableNewsImage} from "@/lib/news/image-hosts";

function Chip({href,active,children}:{href:string;active:boolean;children:React.ReactNode}){
  return <Link href={`/news${href}`} aria-current={active?"true":undefined} className={`pill whitespace-nowrap !py-1 !text-[13px] ${active?"pill-active":"text-muted hover:text-ink"}`}>{children}</Link>;
}

function FilterRow({label,children}:{label:string;children:React.ReactNode}){
  return <div className="grid gap-2 sm:grid-cols-[6.5rem_1fr] sm:items-baseline"><p className="meta">{label}</p><div className="flex flex-wrap gap-1.5">{children}</div></div>;
}

export function NewsFilters({filters}:{filters:DeskFilters}){
  const open=Boolean(filters.category||filters.domain);
  return <div className="card px-5 py-4 md:px-6">
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div className="flex gap-1.5"><Chip href={deskQuery(filters,{view:"threats"})} active={filters.view==="threats"}>Threat stories</Chip><Chip href={deskQuery(filters,{view:"all"})} active={filters.view==="all"}>All stories</Chip></div>
      {open&&<Link href={`/news${deskQuery(filters,{category:null,domain:null})}`} className="meta hover:text-ink">Clear filters ×</Link>}
    </div>
    <details className="group mt-3" open={open}>
      <summary className="meta cursor-pointer list-none hover:text-ink"><span aria-hidden className="mr-1.5 inline-block transition-transform group-open:rotate-90">›</span>Filter by threat type or area</summary>
      <div className="mt-3 grid gap-3">
        <FilterRow label="Threat type"><Chip href={deskQuery(filters,{category:null})} active={!filters.category}>All</Chip>{THREAT_CATEGORIES.map((category)=><Chip key={category} href={deskQuery(filters,{category})} active={filters.category===category}>{CATEGORY_DEFINITIONS[category].short}</Chip>)}</FilterRow>
        <FilterRow label="Area"><Chip href={deskQuery(filters,{domain:null})} active={!filters.domain}>All</Chip>{NEWS_DOMAINS.filter((domain)=>domain!=="other").map((domain)=><Chip key={domain} href={deskQuery(filters,{domain})} active={filters.domain===domain}>{DOMAIN_LABELS[domain]}</Chip>)}</FilterRow>
      </div>
    </details>
  </div>;
}

const DOT=["bg-[var(--line)]","bg-muted","bg-ink","bg-rust","bg-rust"];

/** Everything a story card shows, derived once. */
function story(row:NewsDeskRow){
  const {headline,publisher,viaAggregator}=splitHeadline(row.title,row.sourceName);
  const rawSummary=row.classification?.neutralSummary??row.summary;
  return {
    headline,publisher,viaAggregator,
    summary:summaryEchoesHeadline(rawSummary,headline)?null:rawSummary,
    domains:row.classification?.domains.map((domain)=>DOMAIN_LABELS[domain as NewsDomain]??domain)??[],
    image:displayableNewsImage(row.imageUrl),
    severity:maxSeverity(row),
  };
}

export const hasNewsImage=(row:NewsDeskRow)=>displayableNewsImage(row.imageUrl)!==null;

function ClassificationLine({row,className="mt-2.5"}:{row:NewsDeskRow;className?:string}){
  const classification=row.classification;
  if(!classification)return <p className={`meta ${className}`}>Awaiting classification</p>;
  if(classification.status==="refused")return <p className={`meta ${className}`}>Not classified: the model declined this story</p>;
  if(!classification.relevant)return <p className={`meta ${className}`}>Not a threat signal</p>;
  const signals=classification.signals.filter((signal)=>isThreatCategory(signal.category));
  return <div className={`flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] ${className}`}>
    {signals.map((signal)=>{const level=Math.min(4,Math.max(0,signal.severity));return <span key={signal.category} className="inline-flex items-center gap-1.5">
      <span aria-hidden className={`size-1.5 rounded-full ${DOT[level]}`}/><span className="font-medium">{CATEGORY_DEFINITIONS[signal.category].short}</span><span className={severityClass(signal.severity)}>{SEVERITY_LABELS[level].toLowerCase()} risk</span>
    </span>;})}
    {classification.stage&&<span className="text-muted">{STAGE_LABELS[classification.stage]}</span>}
  </div>;
}

function WhyTagged({row,viaAggregator}:{row:NewsDeskRow;viaAggregator:boolean}){
  if(row.classification?.status!=="classified"||row.classification.signals.length===0)return null;
  return <details className="group mt-2">
    <summary className="meta cursor-pointer list-none hover:text-ink"><span aria-hidden className="mr-1.5 inline-block transition-transform group-open:rotate-90">›</span>Why it was tagged</summary>
    <ul className="mt-2 space-y-1 text-[14px] leading-6 text-muted">{row.classification.signals.map((signal)=><li key={signal.category}>{signal.rationale}</li>)}</ul>
    <p className="meta mt-2">Tagged by {row.classification.model} · feed: {row.sourceName}{viaAggregator?"":` (${SOURCE_KIND_LABELS[row.sourceKind]})`}</p>
  </details>;
}

function Byline({publisher,row,now,domains}:{publisher:string;row:NewsDeskRow;now:number;domains:string[]}){
  return <p className="eyebrow flex flex-wrap items-center gap-x-2 gap-y-1 !tracking-[.08em]">
    <span className="text-ink">{publisher}</span><span aria-hidden>·</span><time dateTime={row.publishedAt}>{relativeTime(row.publishedAt,now)}</time>
    {domains.length>0&&<><span aria-hidden>·</span><span>{domains.join(", ")}</span></>}
  </p>;
}

const riskEdge=(severity:number)=>severity>=3?"before:absolute before:inset-y-5 before:left-0 before:z-10 before:w-[3px] before:rounded-full before:bg-rust":"";

/** The day's lead: the newest story with a publisher image, large. Without an image it is set in type alone. */
export function NewsLead({row,now}:{row:NewsDeskRow;now:number}){
  const s=story(row);
  return <article className={`card relative grid overflow-hidden ${s.image?"lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]":""} ${riskEdge(s.severity)}`}>
    {s.image&&<a href={row.url} target="_blank" rel="noreferrer" tabIndex={-1} aria-hidden className="relative block aspect-[16/10] bg-raised lg:aspect-auto lg:min-h-[26rem]">
      <Image src={s.image} alt="" fill sizes="(min-width: 1024px) 58vw, 100vw" loading="eager" fetchPriority="high" className="object-cover"/>
    </a>}
    <div className={`flex flex-col p-6 md:p-10 ${s.image?"lg:justify-center":"lg:px-14 lg:py-14"}`}>
      <p className="tag self-start">Lead story</p>
      <div className="mt-5"><Byline publisher={s.publisher} row={row} now={now} domains={s.domains}/></div>
      <h2 className={`display mt-3 ${s.image?"text-[clamp(1.7rem,2.8vw,2.6rem)]":"max-w-4xl text-[clamp(1.9rem,3.6vw,3.1rem)]"} leading-[1.06]`}><a href={row.url} target="_blank" rel="noreferrer" className="hover:underline">{s.headline}</a></h2>
      {s.summary&&<p className={`mt-4 text-[16px] leading-7 text-muted ${s.image?"line-clamp-4":"max-w-3xl line-clamp-3"}`}>{s.summary}</p>}
      <ClassificationLine row={row} className="mt-5"/>
      <WhyTagged row={row} viaAggregator={s.viaAggregator}/>
    </div>
  </article>;
}

/** Stories whose publisher supplied an image, as picture cards in rows of three. */
export function NewsPictureGrid({rows,now}:{rows:readonly NewsDeskRow[];now:number}){
  if(rows.length===0)return null;
  return <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{rows.map((row)=>{
    const s=story(row);
    return <li key={row.id} className={`card relative flex flex-col overflow-hidden ${riskEdge(s.severity)}`}>
      <a href={row.url} target="_blank" rel="noreferrer" tabIndex={-1} aria-hidden className="group relative block aspect-[16/9] overflow-hidden bg-raised">
        {s.image&&<Image src={s.image} alt="" fill sizes="(min-width: 1280px) 31vw, (min-width: 640px) 48vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"/>}
      </a>
      <article className="flex flex-1 flex-col p-5">
        <Byline publisher={s.publisher} row={row} now={now} domains={s.domains.slice(0,1)}/>
        <h3 className="mt-2.5 text-[19px] leading-snug font-medium tracking-[-.015em]"><a href={row.url} target="_blank" rel="noreferrer" className="hover:underline">{s.headline}</a></h3>
        {s.summary&&<p className="mt-2 line-clamp-3 text-[14px] leading-6 text-muted">{s.summary}</p>}
        <div className="mt-auto pt-3"><ClassificationLine row={row} className=""/><WhyTagged row={row} viaAggregator={s.viaAggregator}/></div>
      </article>
    </li>;
  })}</ul>;
}

const dayHeading=(day:string,now:number)=>{
  const today=new Date(now).toISOString().slice(0,10);
  const yesterday=new Date(now-86_400_000).toISOString().slice(0,10);
  if(day===today)return "Today";
  if(day===yesterday)return "Yesterday";
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",timeZone:"UTC"});
};

/** Every other story, newest day first, as a readable two-column list. */
export function NewsHeadlines({days,now}:{days:readonly {day:string;stories:NewsDeskRow[]}[];now:number}){
  return <div className="space-y-2">{days.map(({day,stories})=><section key={day} aria-labelledby={`day-${day}`} className="card px-5 py-6 md:px-8 md:py-8">
    <div className="flex items-baseline justify-between gap-4 border-b hairline pb-4"><h3 id={`day-${day}`} className="display text-[clamp(1.3rem,2vw,1.7rem)]">{dayHeading(day,now)}</h3><p className="meta">{stories.length} {stories.length===1?"story":"stories"}</p></div>
    <ol className="grid gap-x-10 lg:grid-cols-2">{stories.map((row)=>{
      const s=story(row);
      return <li key={row.id} className={`relative border-b hairline py-4 last:border-b-0 lg:[&:nth-last-child(2):nth-child(odd)]:border-b-0 ${s.severity>=3?"pl-4 before:absolute before:inset-y-4 before:left-0 before:w-[3px] before:rounded-full before:bg-rust":""}`}>
        <article>
          <Byline publisher={s.publisher} row={row} now={now} domains={s.domains.slice(0,1)}/>
          <h4 className="mt-1.5 text-[16px] leading-snug font-medium tracking-[-.01em]"><a href={row.url} target="_blank" rel="noreferrer" className="hover:underline">{s.headline}</a></h4>
          {s.summary&&<p className="mt-1.5 line-clamp-2 text-[14px] leading-6 text-muted">{s.summary}</p>}
          <ClassificationLine row={row} className="mt-2"/>
          <WhyTagged row={row} viaAggregator={s.viaAggregator}/>
        </article>
      </li>;
    })}</ol>
  </section>)}</div>;
}

export function NewsEmpty(){
  return <div className="card px-6 py-10"><p className="font-medium">No stories match these filters yet.</p><p className="mt-2 text-sm text-muted">Stories appear after the ingestion job runs; threat tags appear after classification. Nothing here is invented.</p></div>;
}
