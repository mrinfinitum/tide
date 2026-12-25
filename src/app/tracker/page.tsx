import type {Metadata} from "next";
import Link from "next/link";
import {cookies} from "next/headers";
import {AppShell} from "@/components/layout/app-shell";
import {PageHero} from "@/components/layout/page-hero";
import {ENTITY_GROUPS,entityBySlug,groupHue,topEntities,type EntityActivity} from "@/lib/frontier/entities";
import {loadTracker} from "@/lib/frontier/tracker-live";
import {splitHeadline} from "@/lib/headline";
import {EntityAvatar,EntityImageCredits} from "@/components/frontier/entity-avatar";
import {SortableCards} from "@/components/frontier/sortable-cards";
import {ENTITIES} from "@/lib/frontier/entities";
import {TRACKER_ORDER_COOKIE,applyOrder,parseTrackerOrder} from "@/lib/frontier/tracker-order";

export const metadata:Metadata={
  title:"Tracker",
  description:"Who is in the news this week: big tech, AI labs and their leaders, frontier and Chinese models, crypto and stablecoins, and robots taking AI into the physical world. Sourced headlines only.",
  alternates:{canonical:"/tracker"},
};
export const dynamic="force-dynamic";

const timeAgo=(iso:string,now:number)=>{const hours=Math.max(0,Math.round((now-Date.parse(iso))/3_600_000));return hours<1?"just now":hours<48?`${hours} h ago`:`${Math.round(hours/24)} days ago`;};
const groupOf=(key:string)=>ENTITY_GROUPS.find((group)=>group.key===key);

/** Horizontal bars of headline mentions, longest first. Each bar carries its group's hue and the name beside it. */
function MentionBars({items,max,showGroup=false,barClass}:{items:readonly EntityActivity[];max:number;showGroup?:boolean;barClass?:string}){
  return <ol className="space-y-2.5">{items.map(({entity,count})=><li key={entity.slug} className={barClass?undefined:groupHue(entity.group)}>
    <Link href={`/tracker/${entity.slug}`} className="group grid grid-cols-[minmax(0,9.5rem)_1fr_2.5rem] items-center gap-3 text-[13px] sm:grid-cols-[minmax(0,12rem)_1fr_3rem]">
      <span className="truncate group-hover:underline">{entity.name}{showGroup&&<span className={`meta block truncate${barClass?" !text-inverse-muted":""}`}>{groupOf(entity.group)?.title}</span>}</span>
      <span aria-hidden className="h-2.5 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--line)_70%,transparent)]"><span className={`${barClass??"hue-dot"} block h-full rounded-full`} style={{width:`${max?Math.max(3,(count/max)*100):0}%`}}/></span>
      <span className="mono text-right text-ink">{count}</span>
    </Link>
  </li>)}</ol>;
}

export default async function TrackerPage({searchParams}:{searchParams:Promise<{group?:string|string[]}>}){
  const raw=(await searchParams).group;
  const groupKey=ENTITY_GROUPS.some((group)=>group.key===raw)?raw as string:undefined;
  const {asOf,activity,storyCount,windowDays,feeds,error}=await loadTracker();
  const now=Date.parse(asOf);
  const known=Object.fromEntries(ENTITY_GROUPS.map((group)=>[group.key,ENTITIES.filter((entity)=>entity.group===group.key).map((entity)=>entity.slug)]));
  const savedOrder=parseTrackerOrder((await cookies()).get(TRACKER_ORDER_COOKIE)?.value,known);
  const groups=ENTITY_GROUPS.filter((group)=>!groupKey||group.key===groupKey);
  const leaders=topEntities(activity,6);
  const max=leaders[0]?.count??0;
  const groupTotals=ENTITY_GROUPS.map((group)=>({group,total:activity.filter((item)=>item.entity.group===group.key).reduce((sum,item)=>sum+item.count,0)}));
  const allMentions=groupTotals.reduce((sum,g)=>sum+g.total,0);
  return <AppShell active="tracker">
    <PageHero tone="violet" eyebrow={`Tracker · last ${windowDays} days`} title="Tracker"
      lede={<p>The labs, people, models, money and machines named in this week&apos;s headlines. A count shows how often a name appears, not whether the coverage is good or bad.</p>}
      stats={[{value:storyCount.toLocaleString("en-US"),label:"Headlines scanned"},{value:activity.filter((item)=>item.count>0).length,label:"Names in the news"},{value:allMentions.toLocaleString("en-US"),label:"Mentions"}]}
      note={<span className={feeds.stale||error?"!text-[#ff8a9a]":""}>{error?"Tracker data is unavailable right now; nothing is shown in its place.":feeds.stale?"Stale: news feeds have missed a scheduled run.":feeds.lastRun?.completedAt?`Feeds last updated ${feeds.lastRun.completedAt.replace("T"," ").slice(0,16)} UTC`:"No completed feed run yet."}</span>}
      visual={!error&&max>0?<figure className="rounded-2xl bg-black/25 p-5 ring-1 ring-white/10">
        <figcaption className="mb-4 flex items-baseline justify-between gap-3"><span className="eyebrow !text-inverse-muted">Most mentioned</span><span className="mono text-[11px] text-inverse-muted">headlines, last {windowDays} days</span></figcaption>
        <MentionBars items={leaders} max={max} showGroup barClass="bg-[#a594ff]"/>
        {allMentions>0&&<div className="mt-5 border-t border-white/10 pt-4">
          <p className="eyebrow mb-2 !text-inverse-muted">Share of mentions by group</p>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-inverse-muted">{groupTotals.map(({group,total})=><li key={group.key}>{group.title} <span className="mono text-[#c9bfff]">{Math.round((total/allMentions)*100)}%</span></li>)}</ul>
        </div>}
      </figure>:undefined}/>

    <nav aria-label="Filter by group" className="card mt-2 flex flex-wrap gap-1.5 px-4 py-3 md:px-6">
      <Link href="/tracker" aria-current={!groupKey?"true":undefined} className={`pill !py-1 !text-[12px] ${!groupKey?"pill-active":"text-muted"}`}>Everything</Link>
      {ENTITY_GROUPS.map((group)=><Link key={group.key} href={`/tracker?group=${group.key}`} aria-current={groupKey===group.key?"true":undefined} className={`pill ${groupHue(group.key)} inline-flex items-center gap-1.5 !py-1 !text-[12px] ${groupKey===group.key?"pill-active":"text-muted"}`}><span aria-hidden className="hue-dot h-1.5 w-1.5 rounded-full"/>{group.title}</Link>)}
    </nav>

    <nav aria-labelledby="name-index" className="card mt-2 px-4 py-5 md:px-6">
      <h2 id="name-index" className="eyebrow">Jump to a name</h2>
      <div className="mt-4 grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-5">{groups.map((group)=><div key={group.key} className={groupHue(group.key)}>
        <p className="mb-2 inline-flex items-center gap-1.5 text-[12px] font-medium"><span aria-hidden className="hue-dot h-1.5 w-1.5 rounded-full"/>{group.title}</p>
        <ul className="space-y-0.5">{activity.filter((item)=>item.entity.group===group.key).sort((a,b)=>b.count-a.count||a.entity.name.localeCompare(b.entity.name)).map(({entity,count})=><li key={entity.slug}>
          <a href={`#${entity.slug}`} className="-mx-1.5 flex items-center gap-2 rounded-lg px-1.5 py-1 text-[13px] hover:bg-[var(--raised)]"><EntityAvatar slug={entity.slug} name={entity.name} size="sm"/><span className="min-w-0 flex-1 truncate">{entity.name}</span><span className="mono text-[11px] text-muted">{count}</span></a>
        </li>)}</ul>
      </div>)}</div>
    </nav>

    {groups.map((group)=>{
      const index=ENTITY_GROUPS.findIndex((g)=>g.key===group.key);
      const items=activity.filter((item)=>item.entity.group===group.key).sort((a,b)=>b.count-a.count);
      const groupMax=items[0]?.count??0;
      const total=items.reduce((sum,item)=>sum+item.count,0);
      return <section key={group.key} className={`pt-14 ${groupHue(group.key)}`} aria-labelledby={`g-${group.key}`}>
        <div className="card hue-glow grid gap-8 p-6 md:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-14">
          <div className="flex flex-col">
            <p className="eyebrow inline-flex items-center gap-2"><span aria-hidden className="hue-dot h-2 w-2 rounded-full"/>Group {String(index+1).padStart(2,"0")}</p>
            <h2 id={`g-${group.key}`} className="display mt-3 text-[clamp(1.8rem,3.2vw,2.8rem)]">{group.title}</h2>
            <p className="mt-3 max-w-md leading-7 text-muted">{group.summary}</p>
            <p className="mt-auto flex items-baseline gap-3 pt-8"><span className="number hue-text text-[clamp(3rem,5vw,4.5rem)] leading-none">{total}</span><span className="text-sm leading-snug text-muted">mentions across {items.length} names<br/>in the last {windowDays} days</span></p>
          </div>
          {groupMax>0?<MentionBars items={items} max={groupMax}/>:<p className="self-center text-sm text-muted">No mentions in the last {windowDays} days.</p>}
        </div>
        <SortableCards group={group.key} title={group.title}
          defaultOrder={items.map((item)=>item.entity.slug)}
          initial={applyOrder(items,savedOrder[group.key],(item)=>item.entity.slug).map((item)=>item.entity.slug)}
          names={Object.fromEntries(items.map((item)=>[item.entity.slug,item.entity.name]))}
          cards={Object.fromEntries(items.map(({entity,count,stories})=>[entity.slug,<article key={entity.slug} id={entity.slug} className="card flex scroll-mt-24 flex-col p-5 md:p-6">
          <div className="-mx-5 -mt-5 mb-1 flex items-center gap-4 rounded-t-[inherit] bg-[linear-gradient(135deg,color-mix(in_srgb,var(--hue)_22%,transparent),transparent_70%)] px-5 py-5 md:-mx-6 md:-mt-6 md:px-6">
            <EntityAvatar slug={entity.slug} name={entity.name} size="lg"/>
            <div className="min-w-0 flex-1"><h3 className="display text-[clamp(1.5rem,2.4vw,1.9rem)] leading-[1.05]"><Link href={`/tracker/${entity.slug}`} data-no-drag="" className="hover:underline">{entity.name}</Link></h3><p className="meta mt-1.5">{count===1?"1 story":`${count} stories`} · last {windowDays} days</p></div>
            <span aria-hidden className="number hue-text text-[2.4rem] leading-none">{count}</span>
          </div>
          {entity.context&&<p className="mt-3 text-[13px] leading-5 text-muted">{entity.context.text} <a href={entity.context.source} target="_blank" rel="noreferrer" className="text-link">{entity.context.publisher}, {entity.context.published}</a></p>}
          {stories.length?<ul className="mt-4 flex-1 divide-y divide-[var(--line)] border-t hairline">{stories.map((story)=>{const {headline,publisher}=splitHeadline(story.title,story.sourceName);return <li key={story.id} className="py-3 text-[15px] leading-snug">
            <a href={story.url} target="_blank" rel="noreferrer" className="hover:underline">{headline}</a>
            <span className="meta mt-1 block">{publisher} · {timeAgo(story.publishedAt,now)}</span>
          </li>;})}</ul>:<p className="mt-4 flex-1 border-t hairline pt-3 text-sm text-muted">No stories in the last {windowDays} days.</p>}
          <Link href={`/tracker/${entity.slug}`} data-no-drag="" className="group mt-4 inline-flex items-center gap-2 self-start rounded-full bg-[var(--raised)] px-3.5 py-1.5 text-[13px] hover:bg-[var(--chip-active)]">Learn more<span aria-hidden className="hue-text transition-transform group-hover:translate-x-0.5">→</span><span className="sr-only"> about {entity.name}: profile, photos, videos and all headlines</span></Link>
          {entity.related?.length?<p className="meta mt-3 border-t hairline pt-3">Related: {entity.related.map((slug,i)=><span key={slug}>{i?", ":""}<Link className="hover:text-ink" href={`/tracker/${slug}`}>{entityBySlug(slug)?.name??slug}</Link></span>)}</p>:null}
        </article>]))}/>
      </section>;
    })}
    <EntityImageCredits slugs={activity.filter((item)=>groups.some((group)=>group.key===item.entity.group)).map((item)=>item.entity.slug)}/>
  </AppShell>;
}
