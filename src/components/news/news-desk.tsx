import Image from "next/image";
import {CardMotion,SHUFFLE} from "@/components/ui/card-shuffle";
import {ShareButton} from "@/components/ui/share-button";
import {absoluteUrl} from "@/lib/frontier/site";
import Link from "next/link";
import type {NewsDeskRow} from "@/lib/data/repositories/news";
import {DESK_SORTS,DESK_SORT_LABELS,NEWS_TOPICS,deskQuery,maxSeverity,storyTopics,type DayVolume,type DeskFilters,type NewsTopicKey} from "@/lib/threat/news-desk";
import {CATEGORY_DEFINITIONS,DOMAIN_LABELS,NEWS_DOMAINS,SEVERITY_LABELS,SOURCE_KIND_LABELS,STAGE_LABELS,THREAT_CATEGORIES,isThreatCategory,type NewsDomain} from "@/lib/threat/taxonomy";
import {relativeTime,severityClass} from "@/components/threat/format";
import {isFeedLinkBoilerplate,splitHeadline} from "@/lib/headline";
import {storySummary} from "@/lib/news/story-summary";
import {displayableNewsImage} from "@/lib/news/image-hosts";

function Chip({href,active,inverse=false,children}:{href:string;active:boolean;inverse?:boolean;children:React.ReactNode}){
  const look=inverse?`inline-flex items-center gap-[.45em] rounded-[8px] px-[.75em] py-[.3em] max-md:min-h-9 text-[12px] leading-[1.35] whitespace-nowrap transition-colors ${active?"bg-white text-[#0d0e0f]":"bg-white/[.07] text-white/75 shadow-[inset_0_0_0_1px_rgba(255,255,255,.14)] hover:text-white"}`
    :`pill pill-sm whitespace-nowrap ${active?"pill-active":"text-muted hover:text-ink"}`;
  return <Link scroll={false} href={`/news${href}`} transitionTypes={[SHUFFLE]} aria-current={active?"true":undefined} className={look}>{children}</Link>;
}

function FilterRow({label,children}:{label:string;children:React.ReactNode}){
  return <div className="grid gap-2 sm:grid-cols-[6.5rem_1fr] sm:items-baseline"><p className="meta">{label}</p><div className="flex flex-wrap gap-1.5">{children}</div></div>;
}

/** The sort, in the card that used to hold the categories too (they now sit in the header). Every choice is a link. */
export function NewsSort({filters}:{filters:DeskFilters}){
  return <div className="card px-5 py-4 md:px-6"><FilterRow label="Sort by">{DESK_SORTS.map((sort)=><Chip key={sort} href={deskQuery(filters,{sort})} active={filters.sort===sort}>{DESK_SORT_LABELS[sort]}</Chip>)}</FilterRow></div>;
}

/** The category chips, with how many stories each holds. Every choice is a link, so it works without JavaScript and
 *  can be shared. */
function CategoryChips({filters,counts,total}:{filters:DeskFilters;counts:Record<NewsTopicKey,number>;total:number}){
  return <><Chip inverse href={deskQuery(filters,{topic:null})} active={!filters.topic}>All <span className="opacity-60">{total}</span></Chip>
    {NEWS_TOPICS.filter((topic)=>counts[topic.key]>0||filters.topic===topic.key).map((topic)=><Chip inverse key={topic.key} href={deskQuery(filters,{topic:topic.key})} active={filters.topic===topic.key}>{topic.label} <span className="opacity-60">{counts[topic.key]}</span></Chip>)}</>;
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
  const summary=storySummary({headline,neutralSummary:row.classification?.neutralSummary,feedSummary:isFeedLinkBoilerplate(row.summary)?null:row.summary,pageDescription:row.pageDescription});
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
  if(!classification.relevant)return <p className={`meta ${className}`}>{row.aiLaunch?"AI launch · not a threat signal":"Not a threat signal"}</p>;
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

/** The publisher's own photo from its feed, shown through this site's image optimizer. Stories without one get no picture.
 *  With `tint`, the desk shows it in one blue so photos from many publishers read as a set; hovering shows its own colours. */
export function StoryPicture({src,sizes,eager=false,tint=false,className=""}:{src:string;sizes:string;eager?:boolean;tint?:boolean;className?:string}){
  return <span className={`relative block overflow-hidden bg-raised ${className}`}>
    <Image src={src} alt="" fill sizes={sizes} loading={eager?"eager":"lazy"} fetchPriority={eager?"high":undefined} className={`object-cover transition-[transform,filter] duration-500 group-hover:scale-[1.03] ${tint?"grayscale contrast-[1.05] group-hover:grayscale-0":""}`}/>
    {tint&&<span aria-hidden className="pointer-events-none absolute inset-0 bg-[var(--desk-blue)] mix-blend-color transition-opacity duration-500 group-hover:opacity-0"/>}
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

/** Publisher and time in the site's mono, the quiet foot of every desk story. */
function SourceMono({publisher,row,now,className="",tone="default"}:{publisher:string;row:NewsDeskRow;now:number;className?:string;tone?:"default"|"inverse"}){
  return <p className={`mono text-[11px] tracking-[.01em] ${tone==="inverse"?"text-white/75":"text-muted"} ${className}`}><span className={tone==="inverse"?"text-white":"text-ink"}>{publisher}</span><span aria-hidden> · </span><time dateTime={row.publishedAt}>{relativeTime(row.publishedAt,now)}</time></p>;
}

const WEEKDAY=(day:string)=>new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US",{weekday:"short",timeZone:"UTC"});

/** The week in one card: stories per UTC day, the high-severity share at the foot of each bar. Counts come from
 *  dailyVolume; this only adds and draws them. Today is still filling and is hatched. */
function WeekCard({days,className=""}:{days:readonly DayVolume[];className?:string}){
  const total=days.reduce((sum,day)=>sum+day.total,0);
  const severe=days.reduce((sum,day)=>sum+day.severe,0);
  const peak=Math.max(1,...days.map((day)=>day.total));
  return <figure className={`glow-panel glow-soft hero-frame glow-blue flex flex-col justify-between gap-6 rounded-panel p-6 md:p-8 ${className}`}>
    <p className="eyebrow kicker !text-inverse-muted [--kicker:var(--glow-a)]">This week</p>
    <div className="flex items-end justify-between gap-6">
      <div className="min-w-0">
        <p className="number text-[clamp(3.6rem,6vw,4.75rem)] leading-[.85]">{total.toLocaleString("en-US")}</p>
        <p className="mt-3 max-w-[15rem] text-[14px] leading-[1.45] text-inverse-muted">stories, {severe} with a high-severity threat signal</p>
      </div>
      <div aria-hidden className="shrink-0">
        <div className="flex h-24 items-end gap-1.5">
          {days.map((day)=>{
            const rest=day.total-day.severe;
            return <div key={day.day} title={`${day.day}${day.partial?" (so far)":""}: ${day.total} stories, ${day.severe} high severity`} className="flex h-full w-3.5 flex-col justify-end gap-[2px] sm:w-4">
              {day.total===0?<span className="block h-[2px] rounded-full bg-white/35"/>:<>
                <span className="block" style={{flexGrow:peak-day.total}}/>
                {rest>0&&<span className={`block min-h-[2px] rounded-t-[4px] ${day.partial?"bg-[repeating-linear-gradient(135deg,rgba(255,255,255,.55)_0_2px,transparent_2px_5px)]":"bg-white/30"}`} style={{flexGrow:rest}}/>}
                {day.severe>0&&<span className={`block min-h-[2px] bg-[#ff6b7d] ${rest>0?"":"rounded-t-[4px]"}`} style={{flexGrow:day.severe}}/>}
              </>}
            </div>;
          })}
        </div>
        <div className="mt-1.5 flex gap-1.5 text-center text-[11px] text-inverse-muted">{days.map((day)=><span key={day.day} className="w-3.5 sm:w-4">{day.partial?"•":WEEKDAY(day.day).charAt(0)}</span>)}</div>
      </div>
    </div>
    <figcaption className="text-[12px] leading-5 text-inverse-muted">Stories per UTC day, oldest to today (still filling). <span className="whitespace-nowrap"><span aria-hidden className="mr-1 inline-block size-2 rounded-[2px] bg-[#ff6b7d]"/>High severity</span></figcaption>
    <div className="sr-only"><table><caption>Stories per UTC day, with how many carry a high-severity threat signal</caption>
      <thead><tr><th scope="col">Day</th><th scope="col">Stories</th><th scope="col">High severity</th></tr></thead>
      <tbody>{days.map((day)=><tr key={day.day}><th scope="row">{day.day}{day.partial?" (so far)":""}</th><td>{day.total}</td><td>{day.severe}</td></tr>)}</tbody>
    </table></div>
  </figure>;
}

/** A second photo story, in the header beside the title. */
function FeatureCard({row,now}:{row:NewsDeskRow;now:number}){
  const s=story(row);
  return <CardMotion id={`story-${row.id}`}><article className="group relative isolate flex min-h-72 flex-col justify-end overflow-hidden rounded-panel bg-raised p-6 text-white md:p-7">
    {s.image&&<div className="absolute inset-0 -z-10"><StoryPicture src={s.image} sizes="(min-width: 1024px) 34vw, 100vw" eager tint className="size-full"/></div>}
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-t from-[#0a0e28]/90 via-[#0a0e28]/35 to-transparent"/>
    <p className="text-[12px] font-semibold text-white/85">{topicOf(row)}</p>
    <h2 className="mt-2 line-clamp-3 text-[clamp(1.3rem,1.9vw,1.6rem)] leading-[1.12] font-light tracking-[-.025em] text-balance"><Link href={storyHref(row)} scroll={false} className="after:absolute after:inset-0 hover:underline">{s.headline}</Link></h2>
    {s.severity>=3&&<p className="mt-2 text-[12px] font-semibold text-[#ff8a9a]">High severity</p>}
    <SourceMono publisher={s.publisher} row={row} now={now} tone="inverse" className="mt-3"/>
  </article></CardMotion>;
}

/** The header of the desk, laid out as a bento in the same dark blue panel as every other header: the title and
 *  category chips, then the week's count and, when the window holds a second photo story, that story. */
export function NewsBento({eyebrow,lede,note,filters,counts,total,days,feature,now}:{eyebrow:string;lede:React.ReactNode;note?:React.ReactNode;filters:DeskFilters;counts:Record<NewsTopicKey,number>;total:number;days:readonly DayVolume[];feature:NewsDeskRow|null;now:number}){
  return <section aria-label="News desk" className="grid gap-3 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
    <header className="glow-panel glow-soft hero-frame glow-blue flex min-w-0 flex-col justify-center rounded-panel px-6 py-10 md:px-10 md:py-12 lg:row-span-2">
      <p className="eyebrow kicker !text-inverse-muted [--kicker:var(--glow-a)]">{eyebrow}</p>
      <h1 className="display mt-4 text-[clamp(2.3rem,4.6vw,3.75rem)] leading-[1]">News desk</h1>
      <div className="mt-4 max-w-xl text-[17px] leading-7 text-pretty text-inverse-muted">{lede}</div>
      {note&&<p className="mt-3 text-[13px] font-medium text-[#ff8a9a]">{note}</p>}
      <nav aria-label="Categories" className="mt-8 flex max-w-2xl flex-wrap gap-1.5"><CategoryChips filters={filters} counts={counts} total={total}/></nav>
    </header>
    {days.length>0&&<WeekCard days={days} className={feature?"":"lg:row-span-2"}/>}
    {feature&&<FeatureCard row={feature} now={now}/>}
  </section>;
}

/** The front of the desk: the newest story large on the page's light surface (so it never reads as part of the dark
 *  header above), and beside it the next few newest as a numbered "Also just in" list. With a publisher photo, the lead
 *  shows it with a frosted panel over its foot; without one it is set in type alone. */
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
  if(!photo)return <article className="group relative flex h-full flex-col p-6 md:p-10">
    {s.severity>=3&&<span aria-hidden className="absolute inset-x-0 top-0 h-[3px] bg-rust"/>}
    <p className="relative"><span className={`eyebrow kicker ${DESK_BLUE}`}>Latest · {topicOf(row)}</span></p>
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

/** A stable 0..2 from the story id, to vary where the no-photo tile's glow sits. Decoration only. */
const coverVariant=(id:string)=>[...id].reduce((sum,char)=>(sum+char.charCodeAt(0))%3,0);

/** One story as a card, the same shape for every story: a 16:10 frame, then the headline, the summary, a "Read more"
 *  cue, the severity line and topics, and the publisher with its time. The frame holds the publisher's own photo from
 *  its feed; a story without one gets a plain type panel in the same frame, labelled "No photo", never a stand-in picture,
 *  or with noPhotoPanel off, the text card below instead. On a phone, where cards stack and need not line up, the
 *  panel is shorter and the strip band shrinks to a single label row.
 *  High-severity stories carry a 3px rust rule under the frame and the "High-severity threat signal" label. */
export function StoryCard({row,now,extra,noPhotoPanel=true,strip=false}:{row:NewsDeskRow;now:number;extra?:React.ReactNode;noPhotoPanel?:boolean;strip?:boolean}){
  const s=story(row);
  if(!s.image&&!noPhotoPanel&&!strip)return <TextCard row={row} now={now} extra={extra}/>;
  return <li className="card group relative flex flex-col overflow-hidden">
    {/* With strip on, the photo is a low band half the usual height, a feel for the story rather than the focus, and a
        story without one gets a plain band of the same height, so every card in the row lines up. */}
    {strip?(s.image?<StoryPicture src={s.image} sizes="(min-width: 1280px) 31vw, (min-width: 640px) 46vw, 100vw" className="aspect-[16/5]"/>
      :<div aria-hidden className={`news-paper news-paper-${coverVariant(row.id)} relative flex aspect-[16/5] items-start justify-between gap-3 px-5 pt-4 max-sm:aspect-auto max-sm:pb-1 md:px-6`}>
        <span className={`eyebrow kicker ${DESK_BLUE} relative truncate`}>{topicOf(row)}</span>
        <span className="mono relative shrink-0 text-[11px] tracking-[.08em] text-muted uppercase">No photo</span>
      </div>)
    :s.image?<StoryPicture src={s.image} sizes="(min-width: 1280px) 31vw, (min-width: 640px) 46vw, 100vw" className="aspect-[16/10]"/>
      :noPhotoPanel&&<div aria-hidden className={`news-paper news-paper-${coverVariant(row.id)} relative flex aspect-[16/10] flex-col justify-between p-5 max-sm:aspect-[16/7] md:p-6`}>
        <p className="relative flex items-center justify-between gap-3">
          <span className={`eyebrow kicker ${DESK_BLUE}`}>{topicOf(row)}</span>
          <span className="mono text-[11px] tracking-[.08em] text-muted uppercase">No photo</span>
        </p>
        <p className="display relative line-clamp-2 text-[clamp(1.5rem,2.2vw,2rem)] leading-[1.1] text-balance">{s.publisher}</p>
      </div>}
    {s.severity>=3&&<span aria-hidden className="h-[3px] bg-rust"/>}
    {/* The frame never changes size; the body takes any spare height, so the source line sits at the foot. */}
    <div className="flex flex-1 flex-col p-5 md:p-6">
      <h3 className="line-clamp-3 text-[17px] leading-snug font-semibold tracking-[-.015em] md:text-[18px]"><Link href={storyHref(row)} scroll={false} className="after:absolute after:inset-0 group-hover:underline">{s.headline}</Link></h3>
      {/* The description is the feed's own summary (or the classifier's); feeds that only repeat the headline get none. */}
      {s.summary&&<p className="mt-2 line-clamp-3 text-[14px] leading-6 text-muted">{s.summary}</p>}
      {/* The whole card is the link (the headline's ::after); this is its visible cue. */}
      <p aria-hidden className="mt-3 text-[14px] font-medium text-ink">Read more <span className="inline-block transition-transform group-hover:translate-x-0.5">→</span></p>
      {s.severity>=3&&<HighRisk className="mt-3"/>}
      <TopicTags row={row} limit={2}/>
      {extra}
      <div className="mt-auto flex items-center justify-between gap-3 pt-5"><SourceLine publisher={s.publisher} row={row} now={now}/><Share row={row} headline={s.headline}/></div>
    </div>
  </li>;
}

/** A story without a publisher photo, built for text alone: a header with its topic (and severity), the headline set
 *  large, a subtext line with the publisher and time, then the brief, which is the story's summary (the feed's own, the
 *  publisher page's description, or the classifier's neutral line), set off by a rule. No picture area at all. */
function TextCard({row,now,extra}:{row:NewsDeskRow;now:number;extra?:React.ReactNode}){
  const s=story(row);
  return <li className="card group relative flex flex-col overflow-hidden">
    {s.severity>=3&&<span aria-hidden className="h-[3px] bg-rust"/>}
    <div className="flex flex-1 flex-col p-5 md:p-6">
      <p className="flex items-center justify-between gap-3 border-b hairline pb-3">
        <span className={`eyebrow kicker ${DESK_BLUE} truncate`}>{topicOf(row)}</span>
        {s.severity>=3&&<span className="shrink-0 text-[12px] font-medium text-rust">High severity</span>}
      </p>
      <h3 className="display mt-4 line-clamp-4 text-[clamp(1.3rem,1.7vw,1.55rem)] leading-[1.15] text-balance"><Link href={storyHref(row)} scroll={false} className="after:absolute after:inset-0 group-hover:underline">{s.headline}</Link></h3>
      <p className="mt-2.5 truncate text-[13px] text-muted"><span className="font-medium text-ink">{s.publisher}</span><span aria-hidden> · </span><time dateTime={row.publishedAt}>{relativeTime(row.publishedAt,now)}</time></p>
      {s.summary&&<p className="mt-4 line-clamp-4 border-l-2 border-[color-mix(in_srgb,var(--desk-ink)_45%,transparent)] pl-3.5 text-[14.5px] leading-6 text-muted text-pretty">{s.summary}</p>}
      <TopicTags row={row} limit={2} className="mt-4"/>
      {extra}
      <div className="mt-auto flex items-center justify-between gap-3 pt-5">
        <p aria-hidden className="text-[14px] font-medium text-ink">Read more <span className="inline-block transition-transform group-hover:translate-x-0.5">→</span></p>
        <Share row={row} headline={s.headline}/>
      </div>
    </div>
  </li>;
}

export function StoryGrid({children}:{children:React.ReactNode}){
  return <ul className="grid gap-2 sm:auto-rows-fr sm:grid-cols-2 xl:grid-cols-3">{children}</ul>;
}

/** A small story card, the desk's everyday unit: the publisher's photo with the story's topic on a tag over its foot,
 *  then the headline and the publisher with its time. On a phone it lies flat, a square thumbnail beside the headline,
 *  so a list of them scans like a feed; from the small breakpoint up it stands, photo on top, so cards sit in rows.
 *  A story without a photo gets a plain type panel in the same frame, labelled "No photo", never a stand-in picture.
 *  High-severity stories carry a rust "High severity" tag in the frame's top corner. */
export function CompactStoryCard({row,now,eager=false}:{row:NewsDeskRow;now:number;eager?:boolean}){
  const s=story(row);
  const frame="relative shrink-0 overflow-hidden rounded-[12px] max-sm:size-[6.5rem] sm:aspect-[16/10] sm:w-full";
  return <li className="card group relative flex gap-3.5 p-2 max-sm:items-start sm:flex-col sm:gap-0">
    <div className={frame}>
      {s.image?<StoryPicture src={s.image} sizes="(min-width: 1280px) 22vw, (min-width: 1024px) 30vw, (min-width: 640px) 46vw, 104px" eager={eager} className="size-full"/>
        :<div aria-hidden className={`news-paper news-paper-${coverVariant(row.id)} flex size-full flex-col justify-between p-3 sm:justify-start sm:gap-2 sm:p-4`}>
          <span className="mono relative text-[10px] tracking-[.08em] text-muted uppercase">No photo</span>
          <span className="display relative line-clamp-2 text-[15px] leading-[1.1] sm:text-[clamp(1.15rem,1.6vw,1.4rem)]">{s.publisher}</span>
        </div>}
      {s.severity>=3&&<span className="absolute top-2 left-2 rounded-[6px] bg-rust px-1.5 py-0.5 text-[10px] font-semibold tracking-[.04em] text-white uppercase">High severity</span>}
      <span className="absolute bottom-2 left-2 max-w-[calc(100%-1rem)] truncate rounded-[6px] bg-[#0b1a4a]/85 px-2 py-1 text-[10.5px] font-semibold tracking-[.05em] text-white uppercase backdrop-blur-sm max-sm:hidden">{topicOf(row)}</span>
    </div>
    <div className="flex min-w-0 flex-1 flex-col sm:px-2 sm:pt-3 sm:pb-1.5">
      <p className={`eyebrow kicker ${DESK_BLUE} truncate sm:hidden`}>{topicOf(row)}</p>
      <h3 className="line-clamp-3 text-[15px] leading-[1.28] font-semibold tracking-[-.015em] text-pretty max-sm:mt-1 sm:text-[15.5px]"><Link href={storyHref(row)} scroll={false} className="after:absolute after:inset-0 group-hover:underline">{s.headline}</Link></h3>
      <SourceMono publisher={s.publisher} row={row} now={now} className="mt-2 truncate sm:mt-auto sm:pt-3"/>
    </div>
  </li>;
}

/** Small story cards in rows: one column of flat cards on a phone, then two, three and four across. */
export function CompactStoryGrid({children,label}:{children:React.ReactNode;label?:string}){
  return <ul aria-label={label} className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{children}</ul>;
}

/** The stories after the lead: one grid, or for the category and publisher sorts a headed grid per group. */
export function NewsCards({groups,now}:{groups:readonly {key:string;label:string|null;stories:NewsDeskRow[]}[];now:number}){
  return <div>{groups.map(({key,label,stories})=><section key={key} aria-labelledby={label?`group-${key}`:undefined} aria-label={label?undefined:"More stories"} className={label?"pt-8 first:pt-6":"pt-2"}>
    {label&&<div className="mb-3 flex items-baseline justify-between gap-4 px-1"><h2 id={`group-${key}`} className="h-section">{label}</h2><span className="meta">{stories.length} {stories.length===1?"story":"stories"}</span></div>}
    <CompactStoryGrid>{stories.map((row)=><CardMotion key={row.id} id={`story-${row.id}`}><CompactStoryCard row={row} now={now}/></CardMotion>)}</CompactStoryGrid>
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

/** Headline-only stories found through an aggregator such as Google News: no photo or summary came with them, so they
 *  are listed compactly with their publisher, time and threat type. Each opens our story page, which links on to the publisher. */
export function NewsHeadlines({rows,now,start=0}:{rows:readonly NewsDeskRow[];now:number;start?:number}){
  if(rows.length===0)return null;
  return <section aria-labelledby="more-headlines" className="card mt-8 px-5 py-6 md:px-8 md:py-8">
    <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b hairline pb-4">
      <h2 id="more-headlines" className={`eyebrow kicker ${DESK_BLUE}`}>More headlines</h2>
      <p className="meta">Found through Google News, which passes on the headline alone</p>
    </div>
    <ol className="md:columns-2 md:gap-10">{rows.map((row,index)=>{const s=story(row);return <li key={row.id} className="group relative grid break-inside-avoid grid-cols-[2.25rem_minmax(0,1fr)] gap-2 border-b hairline py-3.5 last:border-b-0">
      <span aria-hidden className="mono pt-0.5 text-[11px] text-muted">{String(start+index+1).padStart(2,"0")}</span>
      <div className="min-w-0">
        <p className="line-clamp-2 text-[15px] leading-snug font-medium text-pretty"><Link href={storyHref(row)} scroll={false} className="after:absolute after:inset-0 group-hover:underline">{s.headline}</Link></p>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[12.5px] text-muted"><span className="font-medium text-ink">{s.publisher}</span><span aria-hidden>·</span><time dateTime={row.publishedAt}>{relativeTime(row.publishedAt,now)}</time><span aria-hidden>·</span><span>{topicOf(row)}</span>{s.severity>=3&&<><span aria-hidden>·</span><span className="font-medium text-rust">High severity</span></>}</p>
      </div>
    </li>;})}</ol>
  </section>;
}

export function NewsEmpty(){
  return <div className="card px-6 py-10"><p className="font-medium">No stories match these filters yet.</p><p className="mt-2 text-sm text-muted">Stories appear after the ingestion job runs; threat tags appear after classification. Nothing here is invented.</p></div>;
}
