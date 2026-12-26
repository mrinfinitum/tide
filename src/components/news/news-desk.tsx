import Image from "next/image";
import Link from "next/link";
import type {NewsDeskRow} from "@/lib/data/repositories/news";
import {deskQuery,maxSeverity,type DeskFilters} from "@/lib/threat/news-desk";
import {CATEGORY_DEFINITIONS,DOMAIN_LABELS,NEWS_DOMAINS,SEVERITY_LABELS,SOURCE_KIND_LABELS,STAGE_LABELS,THREAT_CATEGORIES,isThreatCategory,type NewsDomain} from "@/lib/threat/taxonomy";
import {relativeTime,severityClass} from "@/components/threat/format";
import {splitHeadline,summaryEchoesHeadline} from "@/lib/headline";
import {displayableNewsImage} from "@/lib/news/image-hosts";

function Chip({href,active,children}:{href:string;active:boolean;children:React.ReactNode}){
  return <Link href={`/news${href}`} aria-current={active?"true":undefined} className={`pill pill-sm whitespace-nowrap ${active?"pill-active":"text-muted hover:text-ink"}`}>{children}</Link>;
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

export const storyHref=(row:NewsDeskRow)=>`/news/${row.id}`;

/** The publisher's own photo from its feed, shown through this site's image optimizer. Stories without one get no picture. */
export function StoryPicture({src,sizes,eager=false,className=""}:{src:string;sizes:string;eager?:boolean;className?:string}){
  return <span className={`relative block overflow-hidden bg-raised ${className}`}>
    <Image src={src} alt="" fill sizes={sizes} loading={eager?"eager":"lazy"} fetchPriority={eager?"high":undefined} className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"/>
  </span>;
}

/** The newest story, large: picture, publisher, time and headline. Everything else is on its page. */
export function NewsLead({row,now}:{row:NewsDeskRow;now:number}){
  const s=story(row);
  const photo=displayableNewsImage(row.imageUrl);
  return <article className={`card group relative grid overflow-hidden ${photo?"lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]":""} ${riskEdge(s.severity)}`}>
    {photo&&<StoryPicture src={photo} sizes="(min-width: 1024px) 58vw, 100vw" eager className="aspect-[16/10] lg:aspect-auto lg:min-h-[24rem]"/>}
    <div className={`flex flex-col p-6 md:p-10 lg:justify-center ${photo?"":"max-w-4xl"}`}>
      <p className="tag self-start">Lead story</p>
      <div className="mt-5"><Byline publisher={s.publisher} row={row} now={now} domains={s.domains.slice(0,1)}/></div>
      <h2 className="display mt-3 text-[clamp(1.7rem,2.8vw,2.5rem)] leading-[1.08]"><Link href={storyHref(row)} className="after:absolute after:inset-0 hover:underline">{s.headline}</Link></h2>
      <p className="meta mt-5">Read the summary and tags →</p>
    </div>
  </article>;
}

const dayHeading=(day:string,now:number)=>{
  const today=new Date(now).toISOString().slice(0,10);
  const yesterday=new Date(now-86_400_000).toISOString().slice(0,10);
  if(day===today)return "Today";
  if(day===yesterday)return "Yesterday";
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",timeZone:"UTC"});
};

/** Every other story, newest day first. Stories that came with a publisher photo are picture cards; the rest are a
 *  compact headline list under them, so no story gets a made-up picture. */
export function NewsCards({days,now}:{days:readonly {day:string;stories:NewsDeskRow[]}[];now:number}){
  return <div className="space-y-10">{days.map(({day,stories})=>{
    const pictured=stories.filter((row)=>displayableNewsImage(row.imageUrl));
    const plain=stories.filter((row)=>!displayableNewsImage(row.imageUrl));
    return <section key={day} aria-labelledby={`day-${day}`}>
      <div className="mb-3 flex items-baseline justify-between gap-4 px-1"><h2 id={`day-${day}`} className="display text-[clamp(1.3rem,2vw,1.7rem)]">{dayHeading(day,now)}</h2><p className="meta">{stories.length} {stories.length===1?"story":"stories"}</p></div>
      {pictured.length>0&&<ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{pictured.map((row)=>{
        const s=story(row);
        return <li key={row.id} className={`card group relative flex flex-col overflow-hidden ${riskEdge(s.severity)}`}>
          <StoryPicture src={displayableNewsImage(row.imageUrl)!} sizes="(min-width: 1280px) 31vw, (min-width: 640px) 48vw, 100vw" className="aspect-[16/9]"/>
          <article className="flex flex-1 flex-col p-5">
            <Byline publisher={s.publisher} row={row} now={now} domains={[]}/>
            <h3 className="mt-2.5 line-clamp-3 text-[18px] leading-snug font-medium tracking-[-.015em]"><Link href={storyHref(row)} className="after:absolute after:inset-0 hover:underline">{s.headline}</Link></h3>
            {s.severity>=3&&<p className="mt-auto pt-3 text-[12px] font-medium text-rust">High-severity threat signal</p>}
          </article>
        </li>;
      })}</ul>}
      {plain.length>0&&<div className={`card px-5 py-2 md:px-6 ${pictured.length?"mt-2":""}`}>
        {pictured.length>0&&<h3 className="eyebrow pt-3 pb-1">More stories</h3>}
        <ul className="grid divide-y hairline lg:grid-cols-2 lg:gap-x-10 lg:divide-y-0">{plain.map((row)=>{
          const s=story(row);
          return <li key={row.id} className={`group relative py-3.5 lg:border-b lg:hairline ${s.severity>=3?"pl-3 before:absolute before:inset-y-4 before:left-0 before:w-[3px] before:rounded-full before:bg-rust":""}`}>
            <Byline publisher={s.publisher} row={row} now={now} domains={[]}/>
            <h4 className="mt-1.5 line-clamp-2 text-[16px] leading-snug font-medium tracking-[-.01em]"><Link href={storyHref(row)} className="after:absolute after:inset-0 hover:underline">{s.headline}</Link></h4>
            {s.severity>=3&&<p className="mt-1 text-[12px] font-medium text-rust">High-severity threat signal</p>}
          </li>;
        })}</ul>
      </div>}
    </section>;
  })}</div>;
}

/** The full story: picture, headline, summary, threat tags and why, and the link to the publisher. */
export function NewsStory({row,now}:{row:NewsDeskRow;now:number}){
  const s=story(row);
  const photo=displayableNewsImage(row.imageUrl);
  return <article className="card overflow-hidden">
    {photo&&<StoryPicture src={photo} sizes="(min-width: 1024px) 960px, 100vw" eager className="aspect-[16/8]"/>}
    <div className="mx-auto max-w-3xl px-6 py-8 md:px-10 md:py-12">
      <Byline publisher={s.publisher} row={row} now={now} domains={s.domains}/>
      <h1 className="display mt-4 text-[clamp(1.9rem,3.6vw,3rem)] leading-[1.06]">{s.headline}</h1>
      {s.summary?<p className="mt-5 text-[18px] leading-8 text-muted">{s.summary}</p>:<p className="mt-5 text-muted">The feed carried no summary for this story.</p>}
      <a href={row.url} target="_blank" rel="noreferrer" className="pill pill-active mt-7 inline-flex">Read it at {s.publisher} ↗</a>
      <div className="mt-10 border-t hairline pt-6">
        <h2 className="eyebrow">How it was tagged</h2>
        <ClassificationLine row={row} className="mt-3"/>
        <WhyTagged row={row} viaAggregator={s.viaAggregator}/>
      </div>
      <p className="meta mt-8">{photo?`The image is the one ${s.publisher} attached in its feed, shown at a smaller size.`:"No image came with this story, so none is shown."} Published <time dateTime={row.publishedAt}>{row.publishedAt.replace("T"," ").slice(0,16)} UTC</time>, first seen here <time dateTime={row.availableAt}>{row.availableAt.replace("T"," ").slice(0,16)} UTC</time>.</p>
    </div>
  </article>;
}

export function NewsEmpty(){
  return <div className="card px-6 py-10"><p className="font-medium">No stories match these filters yet.</p><p className="mt-2 text-sm text-muted">Stories appear after the ingestion job runs; threat tags appear after classification. Nothing here is invented.</p></div>;
}
