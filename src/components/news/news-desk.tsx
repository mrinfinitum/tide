import Image from "next/image";
import {CardMotion,SHUFFLE} from "@/components/ui/card-shuffle";
import {ShareButton} from "@/components/ui/share-button";
import {absoluteUrl} from "@/lib/frontier/site";
import Link from "next/link";
import type {NewsDeskRow} from "@/lib/data/repositories/news";
import {DESK_SORTS,DESK_SORT_LABELS,NEWS_TOPICS,deskQuery,maxSeverity,storyTopics,type DayVolume,type DeskFilters,type NewsTopicKey} from "@/lib/threat/news-desk";
import {CATEGORY_DEFINITIONS,DOMAIN_LABELS,NEWS_DOMAINS,SEVERITY_LABELS,SOURCE_KIND_LABELS,STAGE_LABELS,THREAT_CATEGORIES,isThreatCategory,type NewsDomain} from "@/lib/threat/taxonomy";
import {relativeTime,severityClass} from "@/components/threat/format";
import {splitHeadline} from "@/lib/headline";
import {storySummary} from "@/lib/news/story-summary";
import {displayableNewsImage} from "@/lib/news/image-hosts";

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

/** The page's own color, for kicker dots on light surfaces. */
const DESK_BLUE="[--kicker:#2f7fe0]";

/** The front of the desk: the newest story large on the page's light surface (so it never reads as part of the dark
 *  header above), and beside it the next few newest as a numbered "Also just in" list. With a publisher photo, the lead
 *  shows it with a frosted panel over its foot; without one it is set in type alone, marked "No photo". */
export function NewsFront({lead,next,now}:{lead:NewsDeskRow;next:readonly NewsDeskRow[];now:number}){
  return <section aria-label="Latest stories" className={`card overflow-hidden ${next.length?"lg:grid lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]":""}`}>
    <CardMotion id={`story-${lead.id}`}><LeadBody row={lead} now={now}/></CardMotion>
    {next.length>0&&<aside aria-labelledby="just-in" className="border-t hairline p-6 md:p-8 lg:border-t-0 lg:border-l">
      <h2 id="just-in" className={`eyebrow kicker ${DESK_BLUE}`}>Also just in</h2>
      <ol className="mt-3">{next.map((row,index)=>{const s=story(row);return <li key={row.id} className="group relative grid grid-cols-[2rem_minmax(0,1fr)] gap-2 border-t hairline py-4 first:border-t-0 last:pb-0">
        <span aria-hidden className="mono pt-0.5 text-[12px] text-muted">{String(index+2).padStart(2,"0")}</span>
        <div className="min-w-0">
          <p className="line-clamp-3 text-[16px] leading-snug font-semibold tracking-[-.01em] text-balance"><Link href={storyHref(row)} scroll={false} className="after:absolute after:inset-0 group-hover:underline">{s.headline}</Link></p>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2 text-[13px] text-muted"><span className="font-medium text-ink">{s.publisher}</span><span aria-hidden>·</span><time dateTime={row.publishedAt}>{relativeTime(row.publishedAt,now)}</time>{s.severity>=3&&<><span aria-hidden>·</span><span className="font-medium text-rust">High severity</span></>}</p>
        </div>
      </li>;})}</ol>
    </aside>}
  </section>;
}

function LeadBody({row,now}:{row:NewsDeskRow;now:number}){
  const s=story(row);
  const photo=displayableNewsImage(row.imageUrl);
  if(!photo)return <article className="news-paper group relative flex h-full flex-col p-6 md:p-10">
    {s.severity>=3&&<span aria-hidden className="absolute inset-x-0 top-0 h-[3px] bg-rust"/>}
    <p className="relative flex items-center justify-between gap-3"><span className={`eyebrow kicker ${DESK_BLUE}`}>Latest · {topicOf(row)}</span><span className="mono text-[10px] tracking-[.08em] text-muted uppercase">No photo</span></p>
    <h2 className="display relative mt-8 max-w-3xl text-[clamp(1.85rem,3.3vw,2.9rem)] leading-[1.06] text-balance md:mt-14"><Link href={storyHref(row)} scroll={false} className="after:absolute after:inset-0 hover:underline">{s.headline}</Link></h2>
    {s.summary&&<p className="relative mt-4 line-clamp-3 max-w-2xl text-[17px] leading-7 text-muted">{s.summary}</p>}
    <TopicTags row={row} className="mt-5"/>
    <div className="relative mt-auto flex flex-wrap items-center gap-x-3 gap-y-2 pt-8">
      <SourceLine publisher={s.publisher} row={row} now={now}/>
      {s.severity>=3&&<HighRisk/>}
      <Share row={row} headline={s.headline} className="ml-auto"/>
    </div>
  </article>;
  return <article className="group relative h-full min-h-full overflow-hidden bg-raised">
    <StoryPicture src={photo} sizes="(min-width: 1280px) 760px, 100vw" eager className="aspect-[4/5] h-full sm:aspect-[16/10]"/>
    <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-black/5 to-transparent"/>
    <div className="absolute inset-x-3 bottom-3 rounded-[16px] border border-white/20 bg-black/35 p-5 text-white backdrop-blur-xl sm:inset-x-5 sm:bottom-5 md:p-7">
      <p className="text-[12px] font-semibold tracking-[.02em] text-white/85">Latest · {topicOf(row)}</p>
      <h2 className="display mt-2 line-clamp-3 max-w-4xl text-[clamp(1.45rem,2.6vw,2.3rem)] leading-[1.08] text-white"><Link href={storyHref(row)} scroll={false} className="after:absolute after:inset-0 hover:underline">{s.headline}</Link></h2>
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

const WEEKDAY=(day:string)=>new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US",{weekday:"short",timeZone:"UTC"});

/** The header's chart: stories per UTC day over the last week, the high-severity share at the foot of each bar in
 *  rust. Counts come from dailyVolume; this only draws them. Today is still filling and says so. */
export function NewsVolume({days}:{days:readonly DayVolume[]}){
  const peak=Math.max(1,...days.map((day)=>day.total));
  const severe=days.reduce((sum,day)=>sum+day.severe,0);
  return <figure className="min-w-0 lg:pl-4">
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
      <p className="eyebrow !text-inverse-muted">Stories per day · UTC</p>
      <p className="flex items-center gap-4 text-[12px] text-inverse-muted">
        <span className="inline-flex items-center gap-1.5"><span aria-hidden className="size-2.5 rounded-[3px] bg-white/30"/>All</span>
        <span className="inline-flex items-center gap-1.5"><span aria-hidden className="size-2.5 rounded-[3px] bg-[#ff6b7d]"/>High severity</span>
      </p>
    </div>
    <div aria-hidden className="mt-6 grid h-40 grid-cols-7 items-end gap-2 border-b border-white/15 sm:h-48 sm:gap-3">
      {days.map((day)=>{
        const height=day.total?Math.max(3,day.total/peak*100):0;
        const rest=day.total-day.severe;
        return <div key={day.day} title={`${day.day}${day.partial?" (so far)":""}: ${day.total} stories, ${day.severe} high severity`} className="group/bar flex h-full flex-col items-center justify-end">
          <span className={`number mb-1.5 text-[13px] ${day.partial?"text-inverse-muted":"text-white"}`}>{day.total}</span>
          <div className="flex w-full max-w-11 flex-col gap-[2px]" style={{height:`calc((100% - 1.6rem) * ${height/100})`}}>
            {rest>0&&<span className={`block min-h-[2px] rounded-t-[4px] transition-colors group-hover/bar:bg-white/45 ${day.partial?"bg-[repeating-linear-gradient(135deg,rgba(255,255,255,.3)_0_3px,rgba(255,255,255,.12)_3px_6px)]":"bg-white/30"}`} style={{flexGrow:rest}}/>}
            {day.severe>0&&<span className={`block min-h-[2px] bg-[#ff6b7d] ${rest>0?"":"rounded-t-[4px]"}`} style={{flexGrow:day.severe}}/>}
          </div>
        </div>;
      })}
    </div>
    <div aria-hidden className="mt-2 grid grid-cols-7 gap-2 text-center sm:gap-3">
      {days.map((day)=><span key={day.day} className="text-[11px] leading-4 text-inverse-muted"><span className="block font-medium text-white/85">{day.partial?"Today":WEEKDAY(day.day)}</span>{day.partial?"so far":Number(day.day.slice(8))}</span>)}
    </div>
    <div className="sr-only"><table><caption>Stories per UTC day, with how many carry a high-severity threat signal</caption>
      <thead><tr><th scope="col">Day</th><th scope="col">Stories</th><th scope="col">High severity</th></tr></thead>
      <tbody>{days.map((day)=><tr key={day.day}><th scope="row">{day.day}{day.partial?" (so far)":""}</th><td>{day.total}</td><td>{day.severe}</td></tr>)}</tbody>
    </table></div>
    <figcaption className="mt-4 text-[12px] leading-5 text-inverse-muted">{severe} of this week&apos;s stories carry a high-severity threat signal. Days run midnight to midnight UTC; today is still filling.</figcaption>
  </figure>;
}

/** A stable 0..2 from the story id, to vary where the no-photo tile's glow sits. Decoration only. */
const coverVariant=(id:string)=>[...id].reduce((sum,char)=>(sum+char.charCodeAt(0))%3,0);

/** One story as a blog card, the same size as every other in its grid: the picture sits in a fixed 16:10 frame
 *  (cropped to fill, never stretched), text is held to a few lines and the grid gives every row one height. With a publisher photo: the photo across the top, then the headline, a short summary
 *  and the source. Without one: the headline itself is set large on the card's own light surface over a faint dot grid,
 *  marked "No photo", so nothing reads as a picture of the story. High-severity stories carry a 3px rust
 *  rule under the top and the "High-severity threat signal" label. */
/** extra: page-specific lines under the description (the Threat page puts each story's index contribution here). */
export function StoryCard({row,now,extra}:{row:NewsDeskRow;now:number;extra?:React.ReactNode}){
  const s=story(row);
  const link=<Link href={storyHref(row)} scroll={false} className="after:absolute after:inset-0 group-hover:underline">{s.headline}</Link>;
  return <li className="card group relative flex flex-col overflow-hidden">
    {s.image?<StoryPicture src={s.image} sizes="(min-width: 1280px) 31vw, (min-width: 640px) 46vw, 100vw" className="aspect-[16/10]"/>
      :<div className={`news-paper news-paper-${coverVariant(row.id)} relative flex flex-col gap-4 px-5 pt-5 md:px-6 md:pt-6 sm:min-h-[11.5rem] sm:flex-1`}>
        <p className="relative flex items-center justify-between gap-3">
          <span className={`eyebrow kicker ${DESK_BLUE}`}>{topicOf(row)}</span>
          <span className="mono text-[10px] tracking-[.08em] text-muted uppercase">No photo</span>
        </p>
        <h3 className="display relative line-clamp-4 text-[clamp(1.35rem,1.9vw,1.75rem)] leading-[1.12] text-balance sm:mt-auto">{link}</h3>
      </div>}
    {s.severity>=3&&<span aria-hidden className="h-[3px] bg-rust"/>}
    {/* The picture frame never changes size; the body takes any spare height, so the source line sits at the foot. Without
        a picture the type panel above takes it instead, so the card never ends in a blank gap. */}
    <div className={`flex flex-col p-5 md:p-6 ${s.image?"flex-1":""}`}>
      {s.image&&<div className="flex items-start justify-between gap-3">
        <h3 className="line-clamp-3 text-[17px] leading-snug font-semibold tracking-[-.015em] md:text-[18px]">{link}</h3>
      </div>}
      {/* The description is the feed's own summary (or the classifier's); feeds that only repeat the headline get none. */}
      {s.summary&&<p className={`line-clamp-3 text-[14px] leading-6 text-muted ${s.image?"mt-2":"-mt-1"}`}>{s.summary}</p>}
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
  return <ul className="grid gap-2 sm:auto-rows-fr sm:grid-cols-2 xl:grid-cols-3">{children}</ul>;
}

/** The stories after the lead: one grid, or for the category and publisher sorts a headed grid per group. */
export function NewsCards({groups,now}:{groups:readonly {key:string;label:string|null;stories:NewsDeskRow[]}[];now:number}){
  return <div>{groups.map(({key,label,stories})=><section key={key} aria-labelledby={label?`group-${key}`:undefined} aria-label={label?undefined:"More stories"} className={label?"pt-8 first:pt-6":"pt-2"}>
    {label&&<div className="mb-3 flex items-baseline justify-between gap-4 px-1"><h2 id={`group-${key}`} className="h-section">{label}</h2><span className="meta">{stories.length} {stories.length===1?"story":"stories"}</span></div>}
    <ul className="grid gap-2 sm:auto-rows-fr sm:grid-cols-2 xl:grid-cols-3">{stories.map((row)=><CardMotion key={row.id} id={`story-${row.id}`}><StoryCard row={row} now={now}/></CardMotion>)}</ul>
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
