import type {Metadata} from "next";
import Link from "next/link";
import {cookies} from "next/headers";
import {AppShell} from "@/components/layout/app-shell";
import {ENTITY_GROUPS,entityBySlug,groupHue} from "@/lib/frontier/entities";
import {loadTracker} from "@/lib/frontier/tracker-live";
import {splitHeadline} from "@/lib/headline";
import {EntityAvatar,EntityImageCredits} from "@/components/frontier/entity-avatar";
import {SortableCards} from "@/components/frontier/sortable-cards";
import {TrackerFind} from "@/components/frontier/tracker-find";
import {ENTITIES} from "@/lib/frontier/entities";
import {TRACKER_ORDER_COOKIE,applyOrder,parseTrackerOrder} from "@/lib/frontier/tracker-order";
import {pageMetadata} from "@/lib/frontier/seo";
import {JsonLd} from "@/components/frontier/json-ld";
import {sectionGraph} from "@/lib/frontier/structured-data";
import {StoryLink} from "@/components/news/story-link";
import {CardMotion,SHUFFLE} from "@/components/ui/card-shuffle";

export const metadata:Metadata=pageMetadata({title:"Tracker",description:"Who is in the news this week: big tech, AI labs and their leaders, frontier and Chinese models, crypto and stablecoins, and robots. Sourced headlines only.",path:"/tracker"});
export const dynamic="force-dynamic";

const timeAgo=(iso:string,now:number)=>{const hours=Math.max(0,Math.round((now-Date.parse(iso))/3_600_000));return hours<1?"just now":hours<48?`${hours} h ago`:`${Math.round(hours/24)} days ago`;};

export default async function TrackerPage({searchParams}:{searchParams:Promise<{group?:string|string[]}>}){
  const raw=(await searchParams).group;
  const groupKey=ENTITY_GROUPS.some((group)=>group.key===raw)?raw as string:undefined;
  const {asOf,activity,storyCount,windowDays,feeds,error}=await loadTracker();
  const now=Date.parse(asOf);
  const known=Object.fromEntries(ENTITY_GROUPS.map((group)=>[group.key,ENTITIES.filter((entity)=>entity.group===group.key).map((entity)=>entity.slug)]));
  const savedOrder=parseTrackerOrder((await cookies()).get(TRACKER_ORDER_COOKIE)?.value,known);
  const groups=ENTITY_GROUPS.filter((group)=>!groupKey||group.key===groupKey);
  const groupTotals=ENTITY_GROUPS.map((group)=>({group,total:activity.filter((item)=>item.entity.group===group.key).reduce((sum,item)=>sum+item.count,0)}));
  const allMentions=groupTotals.reduce((sum,g)=>sum+g.total,0);
  const findable=ENTITIES.map((entity)=>({slug:entity.slug,name:entity.name,group:ENTITY_GROUPS.find((group)=>group.key===entity.group)?.title??entity.group})).sort((x,y)=>x.name.localeCompare(y.name));
  const named=activity.filter((item)=>item.count>0).length;
  return <AppShell active="tracker">
    <JsonLd data={sectionGraph("/tracker","CollectionPage")}/>
    {/* A short header: what the page counts, a box that goes straight to any name, and the groups as tabs. */}
    <header className="card px-5 py-6 md:px-8 md:py-8">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between md:gap-10">
        <div className="min-w-0">
          <p className="eyebrow">Tracker · last {windowDays} days</p>
          <h1 className="display mt-2 text-[clamp(2.2rem,4.2vw,3.4rem)]">Tracker</h1>
          <p className="mt-3 max-w-xl leading-7 text-muted">Who this week&apos;s AI headlines name, and how often. {storyCount.toLocaleString("en-US")} headlines scanned, {named} names in the news, {allMentions.toLocaleString("en-US")} mentions. Counts, not sentiment.</p>
          {(error||feeds.stale)&&<p className="mt-2 text-[13px] text-rust">{error?"Tracker data is unavailable right now; nothing is shown in its place.":"Stale: news feeds have missed a scheduled run."}</p>}
        </div>
        <TrackerFind names={findable} className="w-full shrink-0 md:w-80"/>
      </div>
      <nav aria-label="Groups" className="-mx-5 mt-6 flex gap-1.5 overflow-x-auto border-t hairline px-5 pt-5 [scrollbar-width:none] md:mx-0 md:flex-wrap md:overflow-visible md:px-0 [&::-webkit-scrollbar]:hidden">
        <Link scroll={false} transitionTypes={[SHUFFLE]} href="/tracker" aria-current={!groupKey?"true":undefined} className={`pill pill-sm shrink-0 ${!groupKey?"pill-active":"text-muted"}`}>Everything <span className="mono opacity-70">{ENTITIES.length}</span></Link>
        {ENTITY_GROUPS.map((group)=><Link scroll={false} transitionTypes={[SHUFFLE]} key={group.key} href={`/tracker?group=${group.key}`} aria-current={groupKey===group.key?"true":undefined} className={`pill pill-sm ${groupHue(group.key)} inline-flex shrink-0 items-center gap-1.5 ${groupKey===group.key?"pill-active":"text-muted"}`}><span aria-hidden className="hue-dot h-2 w-2 rounded-full"/>{group.title} <span className="mono opacity-70">{ENTITIES.filter((entity)=>entity.group===group.key).length}</span></Link>)}
      </nav>
    </header>

    {groups.map((group)=>{
      const items=activity.filter((item)=>item.entity.group===group.key).sort((a,b)=>b.count-a.count);
      const total=items.reduce((sum,item)=>sum+item.count,0);
      return <section key={group.key} className={`pt-10 md:pt-12 ${groupHue(group.key)}`} aria-labelledby={`g-${group.key}`}>
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-1">
          <h2 id={`g-${group.key}`} className="h-section inline-flex items-center gap-3"><span aria-hidden className="hue-dot h-2.5 w-2.5 rounded-full"/>{group.title}</h2>
          <p className="meta">{items.length} names · {total.toLocaleString("en-US")} mentions in {windowDays} days</p>
        </div>
        <SortableCards group={group.key} title={group.title}
          defaultOrder={items.map((item)=>item.entity.slug)}
          initial={applyOrder(items,savedOrder[group.key],(item)=>item.entity.slug).map((item)=>item.entity.slug)}
          names={Object.fromEntries(items.map((item)=>[item.entity.slug,item.entity.name]))}
          cards={Object.fromEntries(items.map(({entity,count,stories})=>[entity.slug,<CardMotion key={entity.slug} id={`entity-${entity.slug}`}><article id={entity.slug} className="card flex scroll-mt-24 flex-col p-5 md:p-6">
          <div className="-mx-5 -mt-5 mb-1 flex items-center gap-4 rounded-t-[inherit] bg-[linear-gradient(135deg,color-mix(in_srgb,var(--hue)_22%,transparent),transparent_70%)] px-5 py-5 md:-mx-6 md:-mt-6 md:px-6">
            <EntityAvatar slug={entity.slug} name={entity.name} size="lg"/>
            <div className="min-w-0 flex-1"><h3 className="display text-[clamp(1.5rem,2.4vw,1.9rem)] leading-[1.05]"><Link href={`/tracker/${entity.slug}`} data-no-drag="" className="hover:underline">{entity.name}</Link></h3><p className="meta mt-1.5">{count===1?"1 story":`${count} stories`} · last {windowDays} days</p></div>
            <span aria-hidden className="number hue-text text-[2.4rem] leading-none">{count}</span>
          </div>
          {entity.context&&<p className="mt-3 text-[13px] leading-5 text-muted">{entity.context.text} <a href={entity.context.source} target="_blank" rel="noreferrer" className="text-link">{entity.context.publisher}, {entity.context.published}</a></p>}
          {stories.length?<ul className="mt-4 flex-1 divide-y divide-[var(--line)] border-t hairline">{stories.map((story)=>{const {headline,publisher}=splitHeadline(story.title,story.sourceName);return <li key={story.id} className="py-3 text-[15px] leading-snug">
            <StoryLink id={story.id} className="hover:underline">{headline}</StoryLink>
            <span className="t-source mt-1 block">{publisher} · {timeAgo(story.publishedAt,now)}</span>
          </li>;})}</ul>:<p className="mt-4 flex-1 border-t hairline pt-3 text-sm text-muted">No stories in the last {windowDays} days.</p>}
          <Link href={`/tracker/${entity.slug}`} data-no-drag="" className="group mt-4 inline-flex items-center gap-2 self-start rounded-full bg-[var(--raised)] px-3.5 py-1.5 text-[13px] hover:bg-[var(--chip-active)]">Learn more<span aria-hidden className="hue-text transition-transform group-hover:translate-x-0.5">→</span><span className="sr-only"> about {entity.name}: profile, photos, videos and all headlines</span></Link>
          {entity.related?.length?<p className="meta mt-3 border-t hairline pt-3">Related: {entity.related.map((slug,i)=><span key={slug}>{i?", ":""}<Link className="hover:text-ink" href={`/tracker/${slug}`}>{entityBySlug(slug)?.name??slug}</Link></span>)}</p>:null}
        </article></CardMotion>]))}/>
      </section>;
    })}
    <EntityImageCredits slugs={activity.filter((item)=>groups.some((group)=>group.key===item.entity.group)).map((item)=>item.entity.slug)}/>
  </AppShell>;
}
