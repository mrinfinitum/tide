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

/** The category chips, with how many stories each holds. Every choice is a link, so it works without JavaScript and
 *  can be shared. */
function CategoryChips({filters,counts,total}:{filters:DeskFilters;counts:Record<NewsTopicKey,number>;total:number}){
  return <><Chip href={deskQuery(filters,{topic:null})} active={!filters.topic}>All <span className="opacity-60">{total}</span></Chip>
    {NEWS_TOPICS.filter((topic)=>counts[topic.key]>0||filters.topic===topic.key).map((topic)=><Chip key={topic.key} href={deskQuery(filters,{topic:topic.key})} active={filters.topic===topic.key}>{topic.label} <span className="opacity-60">{counts[topic.key]}</span></Chip>)}</>;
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

/** A story's first category as a small label that opens the desk filtered to it. It sits above the card's own link. */
function TopicLabel({row,className=""}:{row:NewsDeskRow;className?:string}){
  const topic=storyTopics(row)[0];
  const label="eyebrow text-[var(--desk-ink)]";
  if(!topic)return <p className={`${label} ${className}`}>News</p>;
  return <p className={className}><Link href={`/news?topic=${topic.key}`} transitionTypes={[SHUFFLE]} className={`${label} relative z-10 hover:underline`}>{topic.label}</Link></p>;
}

/** Publisher and time in the site's mono, the quiet foot of every desk story. */
function SourceMono({publisher,row,now,className="",tone="default"}:{publisher:string;row:NewsDeskRow;now:number;className?:string;tone?:"default"|"inverse"}){
  return <p className={`mono text-[11px] tracking-[.01em] ${tone==="inverse"?"text-white/75":"text-muted"} ${className}`}><span className={tone==="inverse"?"text-white":"text-ink"}>{publisher}</span><span aria-hidden> · </span><time dateTime={row.publishedAt}>{relativeTime(row.publishedAt,now)}</time></p>;
}

const HighSeverity=({className="mt-2"}:{className?:string})=><p className={`inline-flex items-center gap-1.5 text-[12px] font-semibold text-rust ${className}`}><span aria-hidden className="size-1.5 rounded-full bg-rust"/>High severity</p>;

/** Where a story has no photo: the publisher's initial on a ruled tile, marked "No photo". Never a stand-in picture.
 *  High-severity stories get a rust tile. */
function TypeTile({row,publisher,large=false,className=""}:{row:NewsDeskRow;publisher:string;large?:boolean;className?:string}){
  const severe=maxSeverity(row)>=3;
  return <span aria-hidden className={`desk-lines relative flex flex-col justify-between overflow-hidden ${severe?"bg-[color-mix(in_srgb,var(--rust)_12%,var(--surface))]":"bg-surface shadow-[inset_0_0_0_1px_var(--hairline)]"} ${large?"p-6 md:p-8":"p-3.5"} ${className}`}>
    <span className={`display leading-[.8] ${large?"text-[clamp(5rem,11vw,9rem)]":"text-[clamp(2.6rem,4vw,3.75rem)]"} ${severe?"text-rust":"text-[var(--desk-ink)]"}`}>{publisher.trim().charAt(0).toUpperCase()}</span>
    <span className="mono text-[10px] tracking-[.08em] text-muted uppercase">No photo</span>
  </span>;
}

/** The story's frame: the publisher's photo in the desk's tint, else the type tile. */
function Frame({row,image,publisher,sizes,large=false,eager=false,className}:{row:NewsDeskRow;image:string|null;publisher:string;sizes:string;large?:boolean;eager?:boolean;className:string}){
  return image?<StoryPicture src={image} sizes={sizes} eager={eager} tint className={className}/>:<TypeTile row={row} publisher={publisher} large={large} className={className}/>;
}

/** Faint rings behind the title. Decoration only. */
const Rings=()=><svg aria-hidden viewBox="0 0 900 560" preserveAspectRatio="xMidYMid slice" className="pointer-events-none absolute inset-0 size-full text-[var(--desk-ink)]">
  <g fill="none" stroke="currentColor" strokeOpacity=".09" transform="rotate(-8 450 300)">
    <ellipse cx="450" cy="300" rx="520" ry="150" strokeWidth="40"/><ellipse cx="450" cy="300" rx="420" ry="96" strokeWidth="2"/><ellipse cx="450" cy="300" rx="600" ry="220" strokeWidth="2"/>
  </g>
</svg>;

const WEEKDAY=(day:string)=>new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US",{weekday:"short",timeZone:"UTC"});

/** The week in one card: stories per UTC day, the high-severity share at the foot of each bar. Counts come from
 *  dailyVolume; this only adds and draws them. Today is still filling and is hatched. */
function WeekCard({days,className=""}:{days:readonly DayVolume[];className?:string}){
  const total=days.reduce((sum,day)=>sum+day.total,0);
  const severe=days.reduce((sum,day)=>sum+day.severe,0);
  const peak=Math.max(1,...days.map((day)=>day.total));
  return <figure className={`flex flex-col justify-between gap-6 rounded-panel bg-[var(--desk-blue)] p-6 text-white md:p-8 ${className}`}>
    <span className="w-fit rounded-full bg-white/90 px-3 py-1 text-[12px] font-medium text-[#15161c]">This week</span>
    <div className="flex items-end justify-between gap-6">
      <div className="min-w-0">
        <p className="number text-[clamp(3.6rem,6vw,4.75rem)] leading-[.85]">{total.toLocaleString("en-US")}</p>
        <p className="mt-3 max-w-[15rem] text-[14px] leading-[1.45] text-white/85">stories, {severe} with a high-severity threat signal</p>
      </div>
      <div aria-hidden className="shrink-0">
        <div className="flex h-24 items-end gap-1.5">
          {days.map((day)=>{
            const rest=day.total-day.severe;
            return <div key={day.day} title={`${day.day}${day.partial?" (so far)":""}: ${day.total} stories, ${day.severe} high severity`} className="flex h-full w-3.5 flex-col justify-end gap-[2px] sm:w-4">
              {day.total===0?<span className="block h-[2px] rounded-full bg-white/35"/>:<>
                <span className="block" style={{flexGrow:peak-day.total}}/>
                {rest>0&&<span className={`block min-h-[2px] rounded-t-[4px] ${day.partial?"bg-[repeating-linear-gradient(135deg,rgba(255,255,255,.55)_0_2px,transparent_2px_5px)]":"bg-white/40"}`} style={{flexGrow:rest}}/>}
                {day.severe>0&&<span className={`block min-h-[2px] bg-[#ffa3ad] ${rest>0?"":"rounded-t-[4px]"}`} style={{flexGrow:day.severe}}/>}
              </>}
            </div>;
          })}
        </div>
        <div className="mt-1.5 flex gap-1.5 text-center text-[10px] text-white/70">{days.map((day)=><span key={day.day} className="w-3.5 sm:w-4">{day.partial?"•":WEEKDAY(day.day).charAt(0)}</span>)}</div>
      </div>
    </div>
    <figcaption className="text-[12px] leading-5 text-white/75">Stories per UTC day, oldest to today (still filling). <span className="whitespace-nowrap"><span aria-hidden className="mr-1 inline-block size-2 rounded-[2px] bg-[#ffa3ad]"/>High severity</span></figcaption>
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
    {s.severity>=3&&<p className="mt-2 text-[12px] font-semibold text-[#ffa3ad]">High severity</p>}
    <SourceMono publisher={s.publisher} row={row} now={now} tone="inverse" className="mt-3"/>
  </article></CardMotion>;
}

/** The header of the desk, laid out as a bento: the title and category chips large on the page's surface, then the
 *  week's count in the desk's blue and, when the window holds a second photo story, that story. */
export function NewsBento({eyebrow,lede,note,filters,counts,total,days,feature,now}:{eyebrow:string;lede:React.ReactNode;note?:React.ReactNode;filters:DeskFilters;counts:Record<NewsTopicKey,number>;total:number;days:readonly DayVolume[];feature:NewsDeskRow|null;now:number}){
  return <section aria-label="News desk" className="grid gap-3 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
    <header className="card relative flex min-h-[26rem] flex-col items-center justify-center overflow-hidden px-5 py-14 text-center sm:px-10 lg:row-span-2 lg:min-h-[34rem]">
      <Rings/>
      <p className="eyebrow kicker relative [--kicker:var(--desk-ink)]">{eyebrow}</p>
      <h1 className="display relative mt-5 text-[clamp(3.4rem,9vw,7.5rem)] leading-[.95] text-[var(--desk-ink)]">News desk</h1>
      <div className="relative mt-5 max-w-xl text-[17px] leading-7 text-muted md:text-[18px]">{lede}</div>
      {note&&<p className="relative mt-3 text-[13px] font-medium text-rust">{note}</p>}
      <nav aria-label="Categories" className="relative mt-8 flex max-w-2xl flex-wrap justify-center gap-1.5"><CategoryChips filters={filters} counts={counts} total={total}/></nav>
    </header>
    {days.length>0&&<WeekCard days={days} className={feature?"":"lg:row-span-2"}/>}
    {feature&&<FeatureCard row={feature} now={now}/>}
  </section>;
}

/** "Just in": the lead large, with its photo when it has one, and the next newest stacked beside it. When a newer
 *  story without a photo was passed over for the lead, the lead says it is the newest with a photo. */
export function NewsFront({lead,leadIsNewest,next,now}:{lead:NewsDeskRow;leadIsNewest:boolean;next:readonly NewsDeskRow[];now:number}){
  const s=story(lead);
  return <section aria-labelledby="just-in" className="pt-14 md:pt-20">
    <h2 id="just-in" className="display px-1 text-[clamp(2.1rem,3.6vw,3rem)] leading-none">Just in</h2>
    <div className={`mt-6 grid gap-10 ${next.length?"lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-11":""}`}>
      <CardMotion id={`story-${lead.id}`}><article className="group relative">
        <Frame row={lead} image={s.image} publisher={s.publisher} sizes="(min-width: 1280px) 700px, 100vw" large eager className="aspect-[16/10] rounded-[20px]"/>
        <div className="mt-5 flex flex-wrap items-center gap-x-2"><TopicLabel row={lead}/>{!leadIsNewest&&<span className="eyebrow text-[var(--desk-ink)]">· Newest with a photo</span>}</div>
        <h3 className="display mt-3 text-[clamp(1.8rem,3vw,2.5rem)] leading-[1.06]"><Link href={storyHref(lead)} scroll={false} className="after:absolute after:inset-0 hover:underline">{s.headline}</Link></h3>
        {s.summary&&<p className="mt-3 line-clamp-3 max-w-2xl text-[16px] leading-7 text-muted">{s.summary}</p>}
        {s.severity>=3&&<HighSeverity className="mt-3"/>}
        <div className="mt-4 flex items-center justify-between gap-3"><SourceMono publisher={s.publisher} row={lead} now={now}/><Share row={lead} headline={s.headline} className="relative z-10"/></div>
      </article></CardMotion>
      {next.length>0&&<ol aria-label="Next newest" className="hairline lg:border-l lg:pl-11">{next.map((row)=>{const n=story(row);return <CardMotion key={row.id} id={`story-${row.id}`}><li className="group relative grid grid-cols-[minmax(0,1fr)_6.5rem] gap-4 border-t hairline py-5 first:border-t-0 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1fr)_10.5rem] sm:gap-6">
        <div className="min-w-0">
          <TopicLabel row={row}/>
          <h3 className="mt-2 line-clamp-4 text-[19px] leading-[1.2] font-light tracking-[-.02em] text-balance sm:text-[22px]"><Link href={storyHref(row)} scroll={false} className="after:absolute after:inset-0 hover:underline">{n.headline}</Link></h3>
          {n.severity>=3&&<HighSeverity/>}
          <SourceMono publisher={n.publisher} row={row} now={now} className="mt-3"/>
        </div>
        <Frame row={row} image={n.image} publisher={n.publisher} sizes="168px" className="aspect-[4/3] self-start rounded-[14px]"/>
      </li></CardMotion>;})}</ol>}
    </div>
  </section>;
}

/** A stable 0..2 from the story id, to vary where the no-photo tile's glow sits. Decoration only. */
const coverVariant=(id:string)=>[...id].reduce((sum,char)=>(sum+char.charCodeAt(0))%3,0);

/** One story as a card, the same shape for every story: a 16:10 frame, then the headline, the summary, a "Read more"
 *  cue, the severity line and topics, and the publisher with its time. The frame holds the publisher's own photo from
 *  its feed; a story without one gets a plain type panel in the same frame, labelled "No photo", never a stand-in picture.
 *  High-severity stories carry a 3px rust rule under the frame and the "High-severity threat signal" label. */
export function StoryCard({row,now,extra}:{row:NewsDeskRow;now:number;extra?:React.ReactNode}){
  const s=story(row);
  return <li className="card group relative flex flex-col overflow-hidden">
    {s.image?<StoryPicture src={s.image} sizes="(min-width: 1280px) 31vw, (min-width: 640px) 46vw, 100vw" className="aspect-[16/10]"/>
      :<div aria-hidden className={`news-paper news-paper-${coverVariant(row.id)} relative flex aspect-[16/10] flex-col justify-between p-5 md:p-6`}>
        <p className="relative flex items-center justify-between gap-3">
          <span className={`eyebrow kicker ${DESK_BLUE}`}>{topicOf(row)}</span>
          <span className="mono text-[10px] tracking-[.08em] text-muted uppercase">No photo</span>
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

export function StoryGrid({children}:{children:React.ReactNode}){
  return <ul className="grid gap-2 sm:auto-rows-fr sm:grid-cols-2 xl:grid-cols-3">{children}</ul>;
}

/** One story in the Latest grid: the frame, its category, the headline, severity and source. The full summary,
 *  tags and why it was tagged are on the story's own page. */
function DeskCard({row,now}:{row:NewsDeskRow;now:number}){
  const s=story(row);
  // Phones list stories with a small frame on the right; from tablet width each is a column card in the grid.
  return <li className="group relative grid grid-cols-[minmax(0,1fr)_6.5rem] items-start gap-4 border-t hairline pt-6 first:border-t-0 first:pt-0 sm:flex sm:flex-col sm:gap-0 sm:border-t-0 sm:pt-0">
    <Frame row={row} image={s.image} publisher={s.publisher} sizes="(min-width: 1280px) 22vw, (min-width: 640px) 45vw, 104px" className="order-last aspect-[4/3] w-full shrink-0 rounded-[14px] sm:order-none"/>
    <div className="flex min-w-0 flex-1 flex-col sm:mt-4">
      <TopicLabel row={row}/>
      <h3 className="mt-2 line-clamp-4 text-[17px] leading-[1.22] tracking-[-.015em] text-balance sm:text-[19px]"><Link href={storyHref(row)} scroll={false} className="after:absolute after:inset-0 hover:underline">{s.headline}</Link></h3>
      {s.severity>=3&&<HighSeverity/>}
      <SourceMono publisher={s.publisher} row={row} now={now} className="mt-auto pt-3"/>
    </div>
  </li>;
}

/** Everything after the front, on a raised band: the sort, then one grid, or for the category and publisher sorts a
 *  headed grid per group. */
export function NewsLatest({groups,now,filters,count,children}:{groups:readonly {key:string;label:string|null;stories:NewsDeskRow[]}[];now:number;filters:DeskFilters;count:string;children?:React.ReactNode}){
  return <section aria-labelledby="latest" className="mt-14 rounded-panel bg-raised px-5 py-8 md:mt-20 md:px-8 md:py-10">
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div><h2 id="latest" className="display text-[clamp(2.1rem,3.6vw,3rem)] leading-none">Latest</h2><p className="meta mt-2">{count}</p></div>
      <div role="group" aria-label="Sort by" className="flex flex-wrap items-center gap-1.5"><span className="meta mr-1">Sort</span>{DESK_SORTS.map((sort)=><Chip key={sort} href={deskQuery(filters,{sort})} active={filters.sort===sort}>{DESK_SORT_LABELS[sort]}</Chip>)}</div>
    </div>
    {groups.map(({key,label,stories})=><div key={key} className={label?"pt-10":"pt-8"}>
      {label&&<div className="mb-5 flex items-baseline justify-between gap-4 border-b hairline pb-3"><h3 className="h-section">{label}</h3><span className="meta">{stories.length} {stories.length===1?"story":"stories"}</span></div>}
      <ul className="desk-grid grid gap-y-6 sm:grid-cols-2 sm:gap-y-10 xl:grid-cols-4">{stories.map((row)=><CardMotion key={row.id} id={`story-${row.id}`}><DeskCard row={row} now={now}/></CardMotion>)}</ul>
    </div>)}
    {children}
  </section>;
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
