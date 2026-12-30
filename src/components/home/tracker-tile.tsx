import Link from "next/link";
import {EntityAvatar} from "@/components/frontier/entity-avatar";
import {MentionRing} from "@/components/frontier/mention-ring";
import {TrackerEditor, type TrackerGroupOption, type TrackerOption} from "@/components/home/tracker-editor";
import {ENTITIES,ENTITY_GROUPS,groupHue,topEntities,type EntityActivity} from "@/lib/frontier/entities";
import {focusRing,focusedActivity,followsEverything} from "@/lib/frontier/tracker-focus";
import type {TrackerData} from "@/lib/frontier/tracker-live";
import type {Tracker} from "@/lib/frontier/trackers-cookie";
import {splitHeadline} from "@/lib/headline";
import {StoryLink} from "@/components/news/story-link";
import {PricesTile} from "@/components/home/prices-tile";
import type {AssetPrices} from "@/lib/markets/asset-prices";

// One tracker on the home board, as a share ring (the glow panel, like the Threat tile) or as a list of names
// with their newest headline. Every number comes from the tracker data; nothing is estimated.

const TILE="card flex h-full flex-col overflow-hidden p-6";
const TITLE="shrink-0 truncate text-lg leading-6 tracking-[-.02em]";
const DESC="mt-1 shrink-0 line-clamp-1 text-[13px] leading-5 text-muted @sm:line-clamp-2";
const CLIP="tile-clip min-h-0 flex-1 overflow-hidden";
const WIDE="wide:grid wide:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] wide:grid-rows-[minmax(0,1fr)] wide:gap-x-8";
const SIDE="contents wide:flex wide:min-h-0 wide:flex-col";
const Arrow=()=><span aria-hidden className="mono transition-transform group-hover:translate-x-1">⟶</span>;

export type TrackerTileSetup={trackers:Tracker[];groups:TrackerGroupOption[];options:TrackerOption[]};

const groupTitle=(key:string)=>ENTITY_GROUPS.find((group)=>group.key===key)?.title??key;
const feedsLine=(data:TrackerData)=>data.feeds.stale?"Stale: feeds missed a run":data.feeds.minutesSinceRun!==null?`Feeds ${data.feeds.minutesSinceRun<90?`${data.feeds.minutesSinceRun} min`:`${Math.round(data.feeds.minutesSinceRun/60)} h`} ago`:"No feed run yet";

function picksLabel(tracker:Tracker){
  const parts=[...tracker.picks.groups.map(groupTitle),...tracker.picks.slugs.map((slug)=>ENTITIES.find((entity)=>entity.slug===slug)?.name??slug)];
  return parts.length<=2?parts.join(" and "):`${parts.slice(0,2).join(", ")} and ${parts.length-2} more`;
}

/** The names in a list tracker: chosen names in the order chosen, then whole-group members by mentions. */
function listItems(activity:readonly EntityActivity[],tracker:Tracker):EntityActivity[]{
  if(followsEverything(tracker.picks))return topEntities(activity,12);
  const bySlug=new Map(activity.map((item)=>[item.entity.slug,item]));
  const chosen=tracker.picks.slugs.map((slug)=>bySlug.get(slug)).filter((item)=>item!==undefined);
  const grouped=activity.filter((item)=>tracker.picks.groups.includes(item.entity.group)).toSorted((a,b)=>b.count-a.count);
  return [...chosen,...grouped];
}

export function TrackerTile({tracker,data,setup,starter=false,prices=null,now}:{tracker:Tracker;data:TrackerData|null;setup:TrackerTileSetup;starter?:boolean;prices?:AssetPrices[]|null;now?:string}){
  const titleId=`w-t-${tracker.id}`;
  const edit=<TrackerEditor trackers={setup.trackers} editId={tracker.id} groups={setup.groups} options={setup.options} triggerLabel={starter?"Choose names":"Edit"}/>;
  if(tracker.view==="prices"){
    const keys=tracker.picks.assets??[];
    return <PricesTile titleId={titleId} name={tracker.name} edit={edit} now={now??new Date(0).toISOString()} prices={prices&&keys.flatMap((key)=>prices.filter((asset)=>asset.key===key))}/>;
  }
  if(!data)return <section aria-labelledby={titleId} className={TILE}><h2 id={titleId} className={TITLE}>{tracker.name}</h2><p className="mt-4 text-[13px] text-muted">The tracker is unavailable right now.</p></section>;
  const everything=followsEverything(tracker.picks);
  const items=focusedActivity(data.activity,tracker.picks);
  const mentions=items.reduce((sum,item)=>sum+item.count,0);

  if(tracker.view==="list"){
    const list=listItems(data.activity,tracker);
    return <section aria-labelledby={titleId} className={TILE}>
      <div className="flex shrink-0 items-center gap-2.5 pr-20"><h2 id={titleId} className={TITLE}>{tracker.name}</h2>{edit}</div>
      <p className={DESC}>{starter?"A starter list. Choose the names you want to follow.":everything?`The names in the most headlines, last ${data.windowDays} days.`:`Headlines naming each, last ${data.windowDays} days.`}</p>
      {data.feeds.stale&&<p className="mono mt-1 shrink-0 text-[11px] text-rust">Stale: the feeds missed a run</p>}
      {data.error?<p className="mt-4 text-[13px] text-rust">The tracker is unavailable right now.</p>
        :list.length===0?<p className="mt-4 text-[13px] text-muted">Nothing to show yet. Choose what this tracker follows.</p>
        :<ul className="fit mt-3 flex-1 [--fit-gap:.75rem] [--fit-row:.5rem] wide:[--fit-cols:2] wider:[--fit-cols:3] [&>li:nth-child(n+4)]:hidden wide:[&>li:nth-child(n+4)]:block">{list.map((item)=>{const story=item.stories[0];return <li key={item.entity.slug} className={`subcard ${groupHue(item.entity.group)} px-3 py-2`}>
          <div className="flex items-center gap-3">
            <EntityAvatar slug={item.entity.slug} name={item.entity.name}/>
            <div className="min-w-0 flex-1"><Link href={`/tracker/${item.entity.slug}`} className="block truncate text-[14px] hover:underline">{item.entity.name}</Link><p className="mono truncate text-[11px] text-muted">{groupTitle(item.entity.group)}</p></div>
            <span className="text-right"><span className="number hue-text block text-[22px] leading-none">{item.count}</span><span className="mono text-[10px] text-muted">{item.count===1?"story":"stories"}</span></span>
          </div>
          {story?<StoryLink id={story.id} className="mt-2 hidden text-[12.5px] leading-snug text-muted hover:text-ink hover:underline wide:line-clamp-2">{splitHeadline(story.title,story.sourceName).headline}</StoryLink>
            :<p className="mt-2 hidden text-[12.5px] text-muted wide:block">No headlines this week.</p>}
        </li>;})}</ul>}
      <div className="order-last mt-3 flex shrink-0 items-center justify-between gap-3">
        <Link href="/tracker" className="group inline-flex items-center gap-3 text-[13px] text-muted hover:text-ink">All tracked names <Arrow/></Link>
        <span className={`mono text-[11px] ${data.feeds.stale?"text-rust":"text-muted"}`}>{feedsLine(data)}</span>
      </div>
    </section>;
  }

  // A tracker that follows chosen groups or names: its most-mentioned names as a ranked bar list.
  if(!everything){
    const ranked=topEntities(items,8);
    return <section aria-labelledby={titleId} className={TILE}>
      <div className="flex shrink-0 items-center gap-2.5 pr-20"><h2 id={titleId} className={TITLE}>{tracker.name}</h2>{edit}</div>
      <p className={DESC}>{data.error?"Unavailable right now. Nothing is estimated in its place.":`Follows ${picksLabel(tracker)}. Named most, last ${data.windowDays} days. Mentions, not sentiment.`}</p>
      {data.feeds.stale&&<p className="mono mt-1 shrink-0 text-[11px] text-rust">Stale: the feeds missed a run</p>}
      {data.error?null:ranked.length===0?<p className="mt-4 text-[13px] text-muted">Nothing it follows was named in the last {data.windowDays} days.</p>
        :<ol className={`${CLIP} mt-4 grid content-start gap-3 @md/tile:mt-5 ${ranked.length>4?"@md/tile:gap-y-2 wide:grid-cols-2 wide:gap-x-10 wide:[&>li:nth-child(n+7)]:hidden":"@md/tile:gap-4"}`}>{ranked.map((item)=>{const stories=item.stories.slice(0,ranked.length<=2?2:1);return <li key={item.entity.slug} className="@container/row">
          {/* Tiles are one square tall, so rows stay one line high: faces and logos once the tile has room, and the
              newest headlines beside the bar wherever the row itself is wide enough (two each for one or two names). */}
          <div className="flex items-center gap-3 @lg/row:gap-5">
            <span className="hidden @md/tile:block"><EntityAvatar slug={item.entity.slug} name={item.entity.name}/></span>
            <div className="min-w-0 flex-1 @lg/row:max-w-[44%]">
              <div className="flex items-baseline justify-between gap-3 text-[13px] @md/tile:text-[14px]"><span className="truncate"><Link href={`/tracker/${item.entity.slug}`} className="hover:underline">{item.entity.name}</Link> <span className="text-muted">· {groupTitle(item.entity.group)}</span></span><span className="mono shrink-0 text-[11px] text-muted">{item.count} {item.count===1?"story":"stories"}</span></div>
              <div aria-hidden className={`mt-1 h-1.5 rounded-full bg-[var(--line)] @md/tile:mt-1.5 @md/tile:h-2 ${groupHue(item.entity.group)}`}><div className="hue-dot h-full rounded-full" style={{width:`${Math.max(4,100*item.count/ranked[0].count)}%`}}/></div>
              {ranked.length<=3&&stories[0]&&<span className="hidden roomy:block"><StoryLink id={stories[0].id} className="mt-1.5 block truncate text-[12.5px] leading-[18px] text-muted hover:text-ink hover:underline @lg/row:hidden">{splitHeadline(stories[0].title,stories[0].sourceName).headline}</StoryLink></span>}
            </div>
            {stories.length>0&&<ul className="hidden min-w-0 flex-1 gap-0.5 @lg/row:grid">{stories.map((story)=>{const {headline,publisher}=splitHeadline(story.title,story.sourceName);return <li key={story.id} className={`text-[12.5px] leading-[18px] ${stories.length>1?"truncate":"line-clamp-2"}`}>
              <StoryLink id={story.id} className="text-muted hover:text-ink hover:underline">{headline}</StoryLink> <span className="mono text-[11px] text-muted">· {publisher}</span>
            </li>;})}</ul>}
          </div>
        </li>;})}</ol>}
      <div className="order-last mt-3 flex shrink-0 items-center justify-between gap-3">
        <Link href="/tracker" className="group inline-flex items-center gap-3 text-[13px] text-muted hover:text-ink">The tracker <Arrow/></Link>
        <span className={`mono text-[11px] ${data.feeds.stale?"text-rust":"text-muted"}`}>{feedsLine(data)}</span>
      </div>
    </section>;
  }

  const busiest=topEntities(items,3);
  const ring=focusRing(data.activity,tracker.picks);
  return <section aria-labelledby={titleId} className={`glow-panel flex h-full flex-col overflow-hidden rounded-[20px] p-6 ${WIDE}`}>
    <div className={SIDE}>
    <div className="flex shrink-0 items-center gap-2.5 pr-20"><h2 id={titleId} className={TITLE}>{tracker.name}</h2>{edit}</div>
    <p className="mt-1 line-clamp-2 shrink-0 text-[13px] leading-5 text-inverse-muted">{data.error?"Unavailable right now. Nothing is estimated in its place."
      :everything?(busiest.length===0?`No tracked names in the last ${data.windowDays} days of headlines.`:`Who ${data.storyCount.toLocaleString("en-GB")} headlines named, last ${data.windowDays} days. Mentions, not sentiment.`)
      :`Follows ${picksLabel(tracker)}. ${mentions.toLocaleString("en-GB")} ${mentions===1?"mention":"mentions"}, last ${data.windowDays} days.`}</p>
    {busiest.length>0&&<ul className="mt-5 hidden gap-3 wide:grid">{busiest.map((item)=><li key={item.entity.slug} className={groupHue(item.entity.group)}>
      <div className="flex items-baseline justify-between gap-3 text-[13px]"><Link href={`/tracker/${item.entity.slug}`} className="relative z-10 truncate hover:underline">{item.entity.name} <span className="text-inverse-muted">· {groupTitle(item.entity.group)}</span></Link><span className="number shrink-0">{item.count}</span></div>
      <div aria-hidden className="mt-1 h-1.5 rounded-full bg-current/15"><div className="h-full rounded-full" style={{width:`${Math.max(4,100*item.count/busiest[0].count)}%`,background:"var(--hue)"}}/></div>
    </li>)}</ul>}
    <div className="order-last mt-3 flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 wide:order-none wide:mt-auto">
      <Link href="/tracker" className="group inline-flex items-center gap-3 text-[13px]">The tracker <Arrow/></Link>
      <span className={`mono text-[11px] ${data.feeds.stale?"text-inverse-negative":"text-inverse-muted"}`}>{feedsLine(data)}</span>
    </div>
    </div>
    <div className={SIDE}>
    {!data.error&&ring.shares.length>0?<div className="my-auto min-h-0 pt-2 wide:pt-0"><div className="mx-auto w-[min(100%,52cqi)] wide:w-[min(100%,calc(100cqh-3.5rem))]">
      <MentionRing totals={ring.shares} caption={everything?"of all mentions":ring.by==="name"?"of these mentions":"of what it follows"}/>
    </div></div>
      :!data.error&&!everything&&<p className="my-auto pt-2 text-center text-[13px] text-inverse-muted">Nothing it follows was named in the last {data.windowDays} days.</p>}
    </div>
  </section>;
}
