import Image from "next/image";
import {ViewTransition} from "react";
import {ShareButton} from "@/components/ui/share-button";
import {absoluteUrl} from "@/lib/frontier/site";
import Link from "next/link";
import type {NewsDeskRow} from "@/lib/data/repositories/news";
import {DESK_SORTS,DESK_SORT_LABELS,NEWS_TOPICS,deskQuery,maxSeverity,storyTopics,type DeskFilters,type NewsTopicKey} from "@/lib/threat/news-desk";
import {CATEGORY_DEFINITIONS,DOMAIN_LABELS,NEWS_DOMAINS,SEVERITY_LABELS,SOURCE_KIND_LABELS,STAGE_LABELS,THREAT_CATEGORIES,isThreatCategory,type NewsDomain} from "@/lib/threat/taxonomy";
import {relativeTime,severityClass} from "@/components/threat/format";
import {splitHeadline} from "@/lib/headline";
import {storySummary} from "@/lib/news/story-summary";
import {displayableNewsImage} from "@/lib/news/image-hosts";

/** The navigation type the news desk's filter and sort links carry; only it moves the cards (see CardMotion). */
const SHUFFLE="news-shuffle";
const onShuffle=(name:string)=>({[SHUFFLE]:name,default:"none"});

/** Gives a story card a stable identity, so choosing a category or sort slides the cards still shown to their
 *  new places, fades new ones in and old ones out. Other navigations leave the cards alone. */
function CardMotion({id,children}:{id:string;children:React.ReactNode}){
  return <ViewTransition name={`story-${id}`} default="none" update={onShuffle("news-move")} share={onShuffle("news-move")} enter={onShuffle("news-in")} exit={onShuffle("news-out")}>{children}</ViewTransition>;
}

function Chip({href,active,children}:{href:string;active:boolean;children:React.ReactNode}){
  return <Link scroll={false} href={`/news${href}`} transitionTypes={[SHUFFLE]} aria-current={active?"true":undefined} className={`pill pill-sm whitespace-nowrap ${active?"pill-active":"text-muted hover:text-ink"}`}>{children}</Link>;
}

function FilterRow({label,children}:{label:string;children:React.ReactNode}){
  return <div className="grid gap-2 sm:grid-cols-[6.5rem_1fr] sm:items-baseline"><p className="meta">{label}</p><div className="flex flex-wrap gap-1.5">{children}</div></div>;
}

/** The categories across the top, with how many stories each holds, then the sort. Every choice is a link, so it
 *  works without JavaScript and can be shared. */
export function NewsFilters({filters,counts,total}:{filters:DeskFilters;counts:Record<NewsTopicKey,number>;total:number}){
  return <div className="card px-5 py-4 md:px-6">
    <div className="grid gap-3">
      <FilterRow label="Category"><Chip href={deskQuery(filters,{topic:null})} active={!filters.topic}>All <span className="opacity-60">{total}</span></Chip>
        {NEWS_TOPICS.filter((topic)=>counts[topic.key]>0||filters.topic===topic.key).map((topic)=><Chip key={topic.key} href={deskQuery(filters,{topic:topic.key})} active={filters.topic===topic.key}>{topic.label} <span className="opacity-60">{counts[topic.key]}</span></Chip>)}</FilterRow>
      <FilterRow label="Sort by">{DESK_SORTS.map((sort)=><Chip key={sort} href={deskQuery(filters,{sort})} active={filters.sort===sort}>{DESK_SORT_LABELS[sort]}</Chip>)}</FilterRow>
    </div>
  </div>;
}

/** A story's categories as small links that open the news desk filtered to each. They sit above the card's own link. */
function TopicTags({row,className="mt-3",tone="default",limit}:{row:NewsDeskRow;className?:string;tone?:"default"|"inverse";limit?:number}){
  const topics=storyTopics(row).slice(0,limit);
  if(topics.length===0)return null;
  return <ul aria-label="Categories" className={`relative z-10 flex flex-wrap gap-1.5 ${className}`}>{topics.map((topic)=><li key={topic.key}>
    <Link href={`/news?topic=${topic.key}`} transitionTypes={[SHUFFLE]} className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ${tone==="inverse"?"bg-white/15 text-white/90 hover:bg-white/25":"bg-raised text-muted shadow-[inset_0_0_0_1px_var(--hairline)] hover:text-ink"}`}>{topic.label}</Link>
  </li>)}</ul>;
}

const DOT=["bg-[var(--line)]","bg-muted","bg-ink","bg-rust","bg-rust"];

/** Everything a story card shows, derived once. */
function story(row:NewsDeskRow){
  const {headline,publisher,viaAggregator}=splitHeadline(row.title,row.sourceName);
  const summary=storySummary({headline,neutralSummary:row.classification?.neutralSummary,feedSummary:row.summary,pageDescription:row.pageDescription});
  return {
    headline,publisher,viaAggregator,
    summary:summary?.text??null,
    summarySource:summary,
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

export const storyHref=(row:NewsDeskRow)=>`/news/${row.id}`;
/** Shares point at our own story page, which links on to the publisher. */
const Share=({row,headline,tone,className}:{row:NewsDeskRow;headline:string;tone?:"default"|"inverse";className?:string})=><ShareButton url={absoluteUrl(storyHref(row))} title={headline} tone={tone} className={className}/>;

/** The publisher's own photo from its feed, shown through this site's image optimizer. Stories without one get no picture. */
export function StoryPicture({src,sizes,eager=false,className=""}:{src:string;sizes:string;eager?:boolean;className?:string}){
  return <span className={`relative block overflow-hidden bg-raised ${className}`}>
    <Image src={src} alt="" fill sizes={sizes} loading={eager?"eager":"lazy"} fetchPriority={eager?"high":undefined} className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"/>
  </span>;
}

/** A small round mark with the publisher's first letter, beside its name. Decoration only: no logo is implied. */
function SourceLine({publisher,row,now,className=""}:{publisher:string;row:NewsDeskRow;now:number;className?:string}){
  return <p className={`flex min-w-0 items-center gap-2.5 text-[13px] text-muted ${className}`}>
    <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-raised text-[11px] font-semibold text-ink shadow-[inset_0_0_0_1px_var(--hairline)]">{publisher.trim().charAt(0).toUpperCase()}</span>
    <span className="truncate"><span className="font-medium text-ink">{publisher}</span><span aria-hidden> · </span><time dateTime={row.publishedAt}>{relativeTime(row.publishedAt,now)}</time></span>
  </p>;
}

const HighRisk=({className=""}:{className?:string})=><p className={`text-[12px] font-medium text-rust ${className}`}>High-severity threat signal</p>;

/** The story's threat type, else its first area, as a short label for the no-photo tile. */
const topicOf=(row:NewsDeskRow)=>storyTopics(row)[0]?.label??"News";

/** The newest story, full width: the publisher's photo across the page with a frosted panel over its foot holding the
 *  headline, a short summary and the source. Without a photo it is a plain text card. */
export function NewsLead({row,now}:{row:NewsDeskRow;now:number}){
  return <CardMotion id={row.id}><LeadBody row={row} now={now}/></CardMotion>;
}

function LeadBody({row,now}:{row:NewsDeskRow;now:number}){
  const s=story(row);
  const photo=displayableNewsImage(row.imageUrl);
  if(!photo)return <article className="news-cover glow-panel glow-soft glow-blue group relative overflow-hidden rounded-panel p-6 md:p-10">
    <p className="relative flex items-center justify-between gap-3"><span className="eyebrow kicker !text-inverse-muted [--kicker:var(--glow-a)]">Latest · {topicOf(row)}</span><span className="mono text-[10px] tracking-[.08em] text-inverse-muted uppercase">No photo</span></p>
    <h2 className="display relative mt-10 max-w-4xl text-[clamp(1.7rem,3.2vw,2.75rem)] leading-[1.06] text-white md:mt-16"><Link href={storyHref(row)} scroll={false} className="after:absolute after:inset-0 hover:underline">{s.headline}</Link></h2>
    {s.summary&&<p className="relative mt-4 line-clamp-2 max-w-3xl text-[16px] leading-7 text-inverse-muted">{s.summary}</p>}
    <TopicTags row={row} tone="inverse" className="mt-4"/>
    <div className="relative mt-6 flex flex-wrap items-center gap-x-2 text-[13px] text-inverse-muted">
      <span className="font-semibold text-white">{s.publisher}</span><span aria-hidden>·</span><time dateTime={row.publishedAt}>{relativeTime(row.publishedAt,now)}</time>
      {s.severity>=3&&<><span aria-hidden>·</span><span className="font-medium text-[#ff8a9a]">High-severity threat signal</span></>}
      <Share row={row} headline={s.headline} tone="inverse" className="ml-auto"/>
    </div>
  </article>;
  return <article className="group relative overflow-hidden rounded-panel bg-raised">
    <StoryPicture src={photo} sizes="(min-width: 1280px) 1200px, 100vw" eager className="aspect-[4/5] sm:aspect-[16/10] lg:aspect-[16/7]"/>
    <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-black/5 to-transparent"/>
    <div className="absolute inset-x-3 bottom-3 rounded-[16px] border border-white/20 bg-black/35 p-5 text-white backdrop-blur-xl sm:inset-x-5 sm:bottom-5 md:inset-x-7 md:bottom-7 md:p-8">
      <p className="text-[12px] font-semibold tracking-[.02em] text-white/85">Latest</p>
      <h2 className="display mt-2 line-clamp-3 max-w-4xl text-[clamp(1.45rem,2.9vw,2.6rem)] leading-[1.08] text-white"><Link href={storyHref(row)} scroll={false} className="after:absolute after:inset-0 hover:underline">{s.headline}</Link></h2>
      {s.summary&&<p className="mt-3 line-clamp-2 max-w-3xl text-[14px] leading-6 text-white/80 md:text-[15px]">{s.summary}</p>}
      <TopicTags row={row} tone="inverse"/>
      <div className="mt-4 flex flex-wrap items-center gap-x-2 text-[13px] text-white/80">
        <span className="font-semibold text-white">{s.publisher}</span><span aria-hidden>·</span><time dateTime={row.publishedAt}>{relativeTime(row.publishedAt,now)}</time>
        {s.severity>=3&&<><span aria-hidden>·</span><span className="font-medium text-[#ff8a9a]">High-severity threat signal</span></>}
        <Share row={row} headline={s.headline} tone="inverse" className="ml-auto"/>
      </div>
    </div>
  </article>;
}


/** A stable 0..2 from the story id, to vary where the no-photo tile's glow sits. Decoration only. */
const coverVariant=(id:string)=>[...id].reduce((sum,char)=>(sum+char.charCodeAt(0))%3,0);

/** One story as a blog card, the same size as every other in its grid: the picture sits in a fixed 16:10 frame
 *  (cropped to fill, never stretched), text is held to a few lines and the grid gives every row one height. With a publisher photo: the photo across the top, then the headline, a short summary
 *  and the source. Without one: the headline itself is set large on a plain dark tile in the news page's colour,
 *  marked "No photo", so the tile never reads as a picture of the story. High-severity stories carry a 3px rust
 *  rule under the top and the "High-severity threat signal" label. */
/** extra: page-specific lines under the description (the Threat page puts each story's index contribution here). */
export function StoryCard({row,now,extra}:{row:NewsDeskRow;now:number;extra?:React.ReactNode}){
  const s=story(row);
  const link=<Link href={storyHref(row)} scroll={false} className="after:absolute after:inset-0 group-hover:underline">{s.headline}</Link>;
  return <li className="card group relative flex flex-col overflow-hidden">
    {s.image?<StoryPicture src={s.image} sizes="(min-width: 1280px) 31vw, (min-width: 640px) 46vw, 100vw" className="aspect-[16/10]"/>
      :<div className={`news-cover news-cover-${coverVariant(row.id)} glow-panel glow-soft glow-blue relative flex aspect-[16/10] flex-col gap-4 overflow-hidden p-5 md:p-6`}>
        <p className="relative flex items-center justify-between gap-3">
          <span className="eyebrow kicker !text-inverse-muted [--kicker:var(--glow-a)]">{topicOf(row)}</span>
          <span className="mono text-[10px] tracking-[.08em] text-inverse-muted uppercase">No photo</span>
        </p>
        <h3 className="display relative mt-auto line-clamp-3 text-[clamp(1.3rem,1.85vw,1.6rem)] leading-[1.12] text-white">{link}</h3>
      </div>}
    {s.severity>=3&&<span aria-hidden className="h-[3px] bg-rust"/>}
    {/* The picture frame never changes size; the body takes any spare height, so the source line sits at the foot. */}
    <div className="flex flex-1 flex-col p-5 md:p-6">
      {s.image&&<div className="flex items-start justify-between gap-3">
        <h3 className="line-clamp-3 text-[17px] leading-snug font-semibold tracking-[-.015em] md:text-[18px]">{link}</h3>
      </div>}
      {/* The description is the feed's own summary (or the classifier's); feeds that only repeat the headline get none. */}
      {s.summary&&<p className={`line-clamp-3 text-[14px] leading-6 text-muted ${s.image?"mt-2":""}`}>{s.summary}</p>}
      {/* The whole card is the link (the headline's ::after); this is its visible cue. */}
      <p aria-hidden className={`text-[14px] font-medium text-ink ${s.image||s.summary?"mt-3":""}`}>Read more <span className="inline-block transition-transform group-hover:translate-x-0.5">→</span></p>
      {s.severity>=3&&<HighRisk className="mt-3"/>}
      <TopicTags row={row} limit={2}/>
      {extra}
      <div className="mt-auto flex items-center justify-between gap-3 pt-5"><SourceLine publisher={s.publisher} row={row} now={now}/><Share row={row} headline={s.headline}/></div>
    </div>
  </li>;
}

/** Every other story, newest day first: a day heading, then a grid of story cards in time order. Stories that came
 *  with a publisher photo show it; the rest get the no-photo tile, so no story gets a made-up picture. */
/** The grid the news cards sit in, for pages that show a handful of stories (Threat, Economy). */
export function StoryGrid({children}:{children:React.ReactNode}){
  return <ul className="grid auto-rows-fr gap-2 sm:grid-cols-2 xl:grid-cols-3">{children}</ul>;
}

/** The stories after the lead: one grid, or for the category and publisher sorts a headed grid per group. */
export function NewsCards({groups,now}:{groups:readonly {key:string;label:string|null;stories:NewsDeskRow[]}[];now:number}){
  return <div>{groups.map(({key,label,stories})=><section key={key} aria-labelledby={label?`group-${key}`:undefined} aria-label={label?undefined:"More stories"} className={label?"pt-8 first:pt-6":"pt-2"}>
    {label&&<div className="mb-3 flex items-baseline justify-between gap-4 px-1"><h2 id={`group-${key}`} className="h-section">{label}</h2><span className="meta">{stories.length} {stories.length===1?"story":"stories"}</span></div>}
    <ul className="grid auto-rows-fr gap-2 sm:grid-cols-2 xl:grid-cols-3">{stories.map((row)=><CardMotion key={row.id} id={row.id}><StoryCard row={row} now={now}/></CardMotion>)}</ul>
  </section>)}</div>;
}

/** The full story: picture, headline, summary, threat tags and why, and the link to the publisher. */
export function NewsStory({row,now,compact=false}:{row:NewsDeskRow;now:number;compact?:boolean}){
  const s=story(row);
  const photo=displayableNewsImage(row.imageUrl);
  // In the pop-up (compact) the picture is a short band, so the headline and summary are visible without scrolling.
  return <article className="card overflow-hidden">
    {photo&&<StoryPicture src={photo} sizes="(min-width: 1024px) 960px, 100vw" eager className={compact?"aspect-[16/7] max-h-[38dvh] w-full":"aspect-[16/8]"}/>}
    <div className={`mx-auto max-w-3xl px-6 md:px-10 ${compact?"py-7 md:py-9":"py-8 md:py-12"}`}>
      <Byline publisher={s.publisher} row={row} now={now} domains={s.domains}/>
      <h1 className="display mt-4 text-[clamp(1.9rem,3.6vw,3rem)] leading-[1.06]">{s.headline}</h1>
      {s.summary&&<p className="mt-5 text-[18px] leading-8 text-muted">{s.summary}</p>}
      <div className="mt-7 flex flex-wrap items-center gap-3"><a href={row.url} target="_blank" rel="noreferrer" className="pill pill-active inline-flex">Read it at {s.publisher}</a><ShareButton url={absoluteUrl(storyHref(row))} title={s.headline}/></div>
      <div className="mt-10 border-t hairline pt-6">
        <h2 className="eyebrow">How it was tagged</h2>
        <ClassificationLine row={row} className="mt-3"/>
        <WhyTagged row={row} viaAggregator={s.viaAggregator}/>
      </div>
      <p className="meta mt-8">{s.summarySource?.source==="page"&&s.summarySource.readAt?<>The summary is the description {s.publisher} gives on its own article page, read <time dateTime={s.summarySource.readAt}>{s.summarySource.readAt.replace("T"," ").slice(0,16)} UTC</time>. </>:null}{photo?`The image is the one ${s.publisher} attached in its feed, shown at a smaller size.`:"No image came with this story, so none is shown."} Published <time dateTime={row.publishedAt}>{row.publishedAt.replace("T"," ").slice(0,16)} UTC</time>, first seen here <time dateTime={row.availableAt}>{row.availableAt.replace("T"," ").slice(0,16)} UTC</time>.</p>
    </div>
  </article>;
}

export function NewsEmpty(){
  return <div className="card px-6 py-10"><p className="font-medium">No stories match these filters yet.</p><p className="mt-2 text-sm text-muted">Stories appear after the ingestion job runs; threat tags appear after classification. Nothing here is invented.</p></div>;
}
