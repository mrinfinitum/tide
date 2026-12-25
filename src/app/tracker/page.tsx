import type {Metadata} from "next";
import {AppShell} from "@/components/layout/app-shell";
import {ENTITY_GROUPS,entityBySlug} from "@/lib/frontier/entities";
import {loadTracker} from "@/lib/frontier/tracker-live";
import {splitHeadline} from "@/lib/headline";
import {EntityAvatar,EntityImageCredits} from "@/components/frontier/entity-avatar";

export const metadata:Metadata={
  title:"Tracker",
  description:"Who is in the news this week: big tech, AI labs and their leaders, frontier and Chinese models, crypto and stablecoins, and robots taking AI into the physical world. Sourced headlines only.",
  alternates:{canonical:"/tracker"},
};
export const dynamic="force-dynamic";

const timeAgo=(iso:string,now:number)=>{const hours=Math.max(0,Math.round((now-Date.parse(iso))/3_600_000));return hours<1?"just now":hours<48?`${hours} h ago`:`${Math.round(hours/24)} days ago`;};

export default async function TrackerPage({searchParams}:{searchParams:Promise<{group?:string|string[]}>}){
  const raw=(await searchParams).group;
  const groupKey=ENTITY_GROUPS.some((group)=>group.key===raw)?raw as string:undefined;
  const {asOf,activity,storyCount,windowDays,feeds,error}=await loadTracker();
  const now=Date.parse(asOf);
  const groups=ENTITY_GROUPS.filter((group)=>!groupKey||group.key===groupKey);
  return <AppShell active="tracker">
    <header className="card px-6 md:px-12 pt-10 pb-10 md:pt-16">
      <p className="eyebrow">Tracker · last {windowDays} days · {storyCount.toLocaleString("en-US")} headlines scanned</p>
      <h1 className="display mt-4 max-w-5xl text-[clamp(2.3rem,5vw,4.4rem)]"><span className="dim">Who is moving</span> the frontier<span className="dim">, from labs and models to</span> money and machines.</h1>
      <p className="mt-5 max-w-2xl text-lg leading-8 text-muted">Free keyword matching over stored headlines from the news feeds. Counts show how often a name appears, not whether coverage is good or bad. Every story links to its publisher.</p>
      <p className={`meta mt-4 ${feeds.stale||error?"!text-rust":""}`}>{error?"Tracker data is unavailable right now; nothing is shown in its place.":feeds.stale?"Stale: news feeds have missed a scheduled run.":feeds.lastRun?.completedAt?`Feeds last updated ${feeds.lastRun.completedAt.replace("T"," ").slice(0,16)} UTC`:"No completed feed run yet."}</p>
      <nav aria-label="Filter by group" className="mt-7 flex flex-wrap gap-1.5">
        <a href="/tracker" aria-current={!groupKey?"true":undefined} className={`pill !py-1 !text-[12px] ${!groupKey?"pill-active":"text-muted"}`}>Everything</a>
        {ENTITY_GROUPS.map((group)=><a key={group.key} href={`/tracker?group=${group.key}`} aria-current={groupKey===group.key?"true":undefined} className={`pill !py-1 !text-[12px] ${groupKey===group.key?"pill-active":"text-muted"}`}>{group.title}</a>)}
      </nav>
    </header>
    {groups.map((group)=>{
      const items=activity.filter((item)=>item.entity.group===group.key).sort((a,b)=>b.count-a.count);
      return <section key={group.key} className="pt-12" aria-labelledby={`g-${group.key}`}>
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-3"><h2 id={`g-${group.key}`} className="display text-[clamp(1.6rem,3vw,2.4rem)]">{group.title}</h2><p className="text-sm text-muted">{group.summary}</p></div>
        <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">{items.map(({entity,count,stories})=><article key={entity.slug} id={entity.slug} className="card flex scroll-mt-24 flex-col p-5">
          <div className="flex items-center gap-3"><EntityAvatar slug={entity.slug} name={entity.name}/><h3 className="min-w-0 flex-1 text-lg font-medium leading-tight tracking-[-.015em]">{entity.name}</h3><p className="meta whitespace-nowrap"><span className="font-medium text-ink">{count}</span> {count===1?"story":"stories"}</p></div>
          {entity.context&&<p className="mt-2 text-[13px] leading-5 text-muted">{entity.context.text} <a href={entity.context.source} target="_blank" rel="noreferrer" className="text-link">{entity.context.publisher}, {entity.context.published}</a></p>}
          {stories.length?<ul className="mt-4 flex-1 divide-y divide-[var(--line)] border-t hairline">{stories.map((story)=>{const {headline,publisher}=splitHeadline(story.title,story.sourceName);return <li key={story.id} className="py-3 text-[15px] leading-snug">
            <a href={story.url} target="_blank" rel="noreferrer" className="hover:underline">{headline}</a>
            <span className="meta mt-1 block">{publisher} · {timeAgo(story.publishedAt,now)}</span>
          </li>;})}</ul>:<p className="mt-3 flex-1 border-t hairline pt-3 text-sm text-muted">No stories in the last {windowDays} days.</p>}
          {entity.related?.length?<p className="meta mt-3 border-t hairline pt-3">Related: {entity.related.map((slug,index)=><span key={slug}>{index?", ":""}<a className="hover:text-ink" href={`/tracker#${slug}`}>{entityBySlug(slug)?.name??slug}</a></span>)}</p>:null}
        </article>)}</div>
      </section>;
    })}
    <EntityImageCredits slugs={activity.filter((item)=>groups.some((group)=>group.key===item.entity.group)).map((item)=>item.entity.slug)}/>
  </AppShell>;
}
