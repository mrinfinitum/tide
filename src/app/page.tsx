import type {Metadata} from "next";
import Image from "next/image";
import Link from "next/link";
import {cookies} from "next/headers";
import {JsonLd} from "@/components/frontier/json-ld";
import {WidgetBoard} from "@/components/home/widget-board";
import {FittedTrendChart} from "@/components/frontier/trend-chart-view";
import {StatusBadge} from "@/components/frontier/status-badge";
import {AppShell} from "@/components/layout/app-shell";
import {LEVEL_COLOR,ThreatMeter} from "@/components/threat/threat-meter";
import {ENTITIES,ENTITY_GROUPS,groupHue,topEntities} from "@/lib/frontier/entities";
import {TrackerTile} from "@/components/home/tracker-tile";
import {TRACKER_FOCUS_COOKIE} from "@/lib/frontier/tracker-focus";
import {TRACKERS_COOKIE,isStarter,resolveTrackers,trackerTileId} from "@/lib/frontier/trackers";
import {EntityAvatar} from "@/components/frontier/entity-avatar";
import {WATCH_COOKIE} from "@/lib/frontier/watchlist";
import {arrangeStories} from "@/lib/news/arrange";
import {displayableNewsImage} from "@/lib/news/image-hosts";
import {splitHeadline} from "@/lib/headline";
import {CURVE_VIEW,forecastCurve} from "@/lib/frontier/forecast-curve";
import {FORECAST_HORIZONS,FORECASTS,forecastsFor} from "@/lib/frontier/forecasts";
import {LOUNGE_NOTICE,formatLoungeTime} from "@/lib/frontier/lounge";
import {listLoungeCheckIns} from "@/lib/frontier/lounge-store";
import {GALLERY_SCENES} from "@/lib/frontier/gallery";
import {RECENT_RECORD_YEARS,RECORD_YEARS,facet,filterRecords,latestRecords,latestRelease,recordsByMonth} from "@/lib/frontier/records";
import {filterLabel} from "@/lib/frontier/filters";
import {evidenceTotals} from "@/lib/frontier/records-insights";
import {SITE_DESCRIPTION,SITE_NAME,absoluteUrl} from "@/lib/frontier/site";
import {CURRENT_TAXONOMY} from "@/lib/frontier/taxonomy";
import {currentTimeMs,decimalYearAt,TIMELINE_END,TIMELINE_START,trackPercent} from "@/lib/frontier/timeline";
import {timelineCrossings} from "@/lib/frontier/trend-data";
import {THREAT_INDEX_CONFIG} from "@/lib/threat/engine";
import {loadLatestNews,loadThreatHeadlines,loadThreatPosture} from "@/lib/threat/live";
import {loadTracker} from "@/lib/frontier/tracker-live";
import {buildTrendCharts} from "@/lib/frontier/trend-chart";
import {trendSeries} from "@/lib/frontier/trend-data";
import {trendFreshness} from "@/lib/frontier/trend-freshness";
import {loadAiIndexView} from "@/lib/markets/ai-index-data";
import {BOARD_COOKIE,isTrackerTile,parseBoard,type TileId} from "@/lib/frontier/widgets";
import {formatRating,formatWatts,humanityKardashev} from "@/lib/kardashev/scale";
import {pageMetadata} from "@/lib/frontier/seo";
import {loadStablecoinSummary} from "@/lib/stablecoins/live";
import {recentHistory,signedPercent,usdCompact} from "@/lib/stablecoins/view";
import {agencyLabel,ruleStage} from "@/lib/data/providers/federal-register";
import {STABLECOIN_COINS,STABLECOIN_SOURCE} from "@/lib/data/providers/stablecoins";
import {Sparkline} from "@/components/indicators/sparkline";
import {ShareBar} from "@/components/economy/stablecoin-charts";
import {StoryLink} from "@/components/news/story-link";
import {loadArtsNews} from "@/lib/arts/live";
import {ARTS_TOOLS} from "@/lib/arts/tools";
import {mixView,type MixView} from "@/lib/energy/electricity-mix";
import {DEALS,DEAL_COMPANIES} from "@/lib/economy/circular-deals-data";
import {bindingDeals,dealsBySize,totalsByKind,usdShort} from "@/lib/economy/circular-deals";
import {PROJECT_STAGES,aiCapitalProjects} from "@/lib/research/ai-capital-data";

export const metadata:Metadata={
  ...pageMetadata({title:SITE_NAME,description:"Non-commercial public index of AI and technology risk, 2026 to 2045: sourced incident records, a daily threat index, versioned taxonomy and labeled forecasts.",path:"/"}),
  title:{absolute:`${SITE_NAME} · Technology risk index, 2026–2045`},
};
export const dynamic="force-dynamic";

const AXIS_YEARS=[2025,2030,2035,2040,2045];
// Ordered for the scenes card's mosaic: a landscape lead, two portraits, then squares. A one-square card shows
// the first four as a 2×2; a two-square card the lead plus four; three or four squares the lead, both portraits
// at full height and four squares. Each slot gets an image of roughly its own shape, so little is cropped.
const HOME_SCENES=["orbit","maglev-hall","robot-caretaker","energy-island","microgrid","autonomous-tractor","robotaxi-kerb"].map((slug)=>GALLERY_SCENES.find((scene)=>scene.slug===slug)).filter((scene)=>scene!==undefined);
const SCENE_SLOT=[
  {li:"wide:col-span-2 wide:row-span-2",sizes:"(min-width: 1024px) 30vw, 45vw",lead:true},
  {li:"wider:row-span-2",sizes:"(min-width: 1024px) 14vw, 45vw",lead:false},
  {li:"wider:row-span-2",sizes:"(min-width: 1024px) 14vw, 45vw",lead:false},
  {li:"",sizes:"(min-width: 1024px) 14vw, 45vw",lead:false},
  {li:"hidden wide:block",sizes:"(min-width: 1024px) 14vw, 45vw",lead:false},
  {li:"hidden wider:block",sizes:"(min-width: 1024px) 14vw, 45vw",lead:false},
  {li:"hidden wider:block",sizes:"(min-width: 1024px) 14vw, 45vw",lead:false},
];
const ago=(iso:string,nowMs:number)=>{const minutes=Math.max(0,Math.round((nowMs-Date.parse(iso))/60000));return minutes<60?`${minutes} min ago`:minutes<48*60?`${Math.round(minutes/60)} h ago`:`${Math.round(minutes/1440)} d ago`;};
// Every board widget is the same rounded square: a header, a middle that clips what does not fit, a footer.
const TILE="card flex h-full flex-col overflow-hidden p-6";
const TITLE="shrink-0 text-lg leading-6 tracking-[-.02em]";
const DESC="mt-1 shrink-0 line-clamp-1 text-[13px] leading-5 text-muted @sm:line-clamp-2";
const CLIP="tile-clip min-h-0 flex-1 overflow-hidden";
const FOOT="order-last mt-3 inline-flex shrink-0 items-center gap-3 text-[13px] text-muted wide:order-none";
// Two squares or wider, a tile splits into a text column and a visual column. Each side is `contents` in a
// single square, so its children stack in one column as before (footers sort last with order-last).
const WIDE="wide:grid wide:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] wide:grid-rows-[minmax(0,1fr)] wide:gap-x-8";
const SIDE="contents wide:flex wide:min-h-0 wide:flex-col";
const Arrow=()=><span aria-hidden className="mono transition-transform group-hover:translate-x-1">⟶</span>;
// One region's electricity mix as a single stacked bar, in the Energy page's colors (neutral parts in ink).
const MixBar=({view}:{view:MixView})=><div>
  <div className="flex items-baseline justify-between gap-3 text-[13px]"><span>{view.name}, {view.year}</span><span className="mono text-[11px] text-muted">{view.lowCarbon.toFixed(0)}% low-carbon</span></div>
  <div aria-hidden className="mt-1.5 flex h-3 gap-[2px] overflow-hidden rounded-full">{view.parts.filter((part)=>part.share>0).map((part)=><span key={part.key} title={`${part.label}: ${part.share.toFixed(1)}%`} className={`h-full ${part.hue??""}`} style={{flex:part.share,background:part.hue?"var(--hue)":"var(--ink)",opacity:part.hue?1:part.shade??.35}}/>)}</div>
</div>;
const STAGE_LABEL=new Map(PROJECT_STAGES.map((stage)=>[stage.id,stage.label]));
const COMPANY_NAME=new Map(DEAL_COMPANIES.map((company)=>[company.key,company.name]));

export default async function Observatory(){
  const records=latestRecords();
  const verified=filterRecords(records,{status:"verified"});
  const scenarios=filterRecords(records,{era:"era:2045-horizon"});
  const release=latestRelease();
  // Failure modes across verified records, commonest first, for the search card's quick filters.
  const allModes=facet(verified,"mode");
  const commonModes=allModes.slice(0,10);
  const jar=await cookies();
  const trackersRaw=jar.get(TRACKERS_COOKIE)?.value, watchRaw=jar.get(WATCH_COOKIE)?.value;
  const trackers=resolveTrackers(trackersRaw,{watch:watchRaw,focus:jar.get(TRACKER_FOCUS_COOKIE)?.value});
  // Tracker tiles whose tracker was deleted are dropped from the board.
  const board=parseBoard(jar.get(BOARD_COOKIE)?.value).filter((item)=>!isTrackerTile(item.id)||trackers.some((t)=>trackerTileId(t.id)===item.id));
  const on=(id:TileId)=>board.some((item)=>item.id===id);
  const nowMs=currentTimeMs();
  const [{index,feeds,error},headlines,lounge,tracker,markets,news,stablecoins,arts]=await Promise.all([
    loadThreatPosture(),
    on("headlines")?loadThreatHeadlines(5,new Date(nowMs)):null,
    on("lounge")?listLoungeCheckIns(2).catch(()=>null):null,
    board.some((item)=>isTrackerTile(item.id))?loadTracker(new Date(nowMs)):null,
    on("markets")?loadAiIndexView(new Date(nowMs)):null,
    on("news")?loadLatestNews(40,new Date(nowMs)):null,
    on("stablecoins")?loadStablecoinSummary(new Date(nowMs)):null,
    on("arts")?loadArtsNews(new Date(nowMs),6):null,
  ]);
  const live=index?.status==="live"&&index.score!==null?index:null;
  const top=live?.components.toSorted((a,b)=>b.score-a.score).slice(0,3)??[];
  const now=decimalYearAt(nowMs);
  const curve=forecastCurve(now,FORECAST_HORIZONS);
  const crossings=timelineCrossings(nowMs);
  const firstCrossing=crossings[0];
  const horizons=FORECAST_HORIZONS.map((horizon)=>{const items=forecastsFor({horizon});return {horizon,lead:items[0],count:items.length};});
  const latest=verified[0];
  const horizonSeries=on("trend")?trendSeries("agent-horizon"):undefined;
  const trend=horizonSeries?{series:horizonSeries,freshness:trendFreshness(horizonSeries,nowMs),
    // The first paint, before the card is measured; FittedTrendChart then redraws at the card's exact size.
    charts:buildTrendCharts(horizonSeries,{now,height:(width)=>width/1.867})}:null;
  const hasImage=(row:{imageUrl:string|null})=>displayableNewsImage(row.imageUrl)!==null;
  const newsLayout=news?arrangeStories(news.rows,hasImage,{featuredCount:2}):null;
  const newsPictures=(newsLayout?.featured.length??0)>=2;
  const trackerOptions=ENTITIES.map((entity)=>({slug:entity.slug,name:entity.name,group:entity.group,groupTitle:ENTITY_GROUPS.find((group)=>group.key===entity.group)?.title??entity.group,hue:groupHue(entity.group)}));
  const groupTitle=(key:string)=>ENTITY_GROUPS.find((group)=>group.key===key)?.title??key;
  const trackerGroups=ENTITY_GROUPS.map((group)=>({key:group.key,title:group.title,hue:groupHue(group.key),size:ENTITIES.filter((entity)=>entity.group===group.key).length}));
  const pct=(value:number|null)=>value===null?"—":`${value>0?"+":value<0?"−":""}${Math.abs(value).toFixed(1)}%`;
  // Only the widgets on this visitor's board are sent to the browser.
  const onBoard=(nodes:Record<string,React.ReactNode>)=>Object.fromEntries(Object.entries(nodes).filter(([id])=>on(id as TileId)));
  const trackerSetup={trackers,groups:trackerGroups,options:trackerOptions};
  const months=recordsByMonth(verified,RECENT_RECORD_YEARS.from,RECENT_RECORD_YEARS.to);
  const recordYears=Array.from({length:RECENT_RECORD_YEARS.to-RECENT_RECORD_YEARS.from+1},(_,i)=>RECENT_RECORD_YEARS.from+i);
  const peak=Math.max(1,...months.map((m)=>m.count));

  return <AppShell active="home" overlay>
    <JsonLd data={{"@context":"https://schema.org","@type":"Dataset",name:SITE_NAME,description:SITE_DESCRIPTION,url:absoluteUrl("/"),isAccessibleForFree:true,
      creator:{"@type":"Organization",name:SITE_NAME},temporalCoverage:"2024/2045",keywords:["AI incidents","technology risk","agents","provenance","forecasting"],
      distribution:[{"@type":"DataDownload",encodingFormat:"application/json",contentUrl:absoluteUrl("/api/v1/releases/latest.json")}]}}/>

    {/* Full-bleed hero over an AI-generated 2045 concept image (labeled as such). The navigation floats
        over the top of it; the text and controls pin dark colors so they read in both themes. */}
    <header className="on-image relative isolate flex min-h-[640px] flex-col overflow-hidden bg-[#0b0c0d] px-6 pt-48 pb-6 md:min-h-[min(86vh,820px)] md:px-12 md:pt-40 md:pb-8">
      <Image src="/images/hero-2045.webp" alt="" fill preload sizes="100vw" className="-z-20 object-cover object-[50%_62%]"/>
      <div aria-hidden className="hero-photo-shade absolute inset-0 -z-10"/>
      <div className="mx-auto flex max-w-4xl flex-1 flex-col items-center justify-center text-center">
        <p className="eyebrow">Observatory · taxonomy {CURRENT_TAXONOMY.version}</p>
        <h1 className="display mt-6 text-[clamp(2.9rem,7.4vw,6.75rem)] leading-[.96]">Technology risk,<br/><span className="text-muted">on the record.</span></h1>
        <p className="mt-6 max-w-md text-[15px] leading-7 text-muted md:text-base">Verified AI incidents with hashed sources, and forecasts to 2045 that say what would prove them wrong.</p>
        <div className="pill-group mt-9 !gap-1 !p-1">
          <Link href="/horizon-2045" className="group inline-flex items-center gap-2 whitespace-nowrap !bg-[#ececec] !px-3 !py-2.5 !text-[#111214] sm:!px-4">Read the forecast <span className="max-sm:hidden"><Arrow/></span></Link>
          <Link href="/records" className="group inline-flex items-center gap-2 whitespace-nowrap !px-3 !py-2.5 !text-[#f4f4f4] sm:!px-4">Browse the records <span className="max-sm:hidden"><Arrow/></span></Link>
        </div>
      </div>
      <div className="eyebrow mt-12 flex flex-wrap justify-between gap-x-6 gap-y-1">
        <span>{verified.length} verified records · {scenarios.length} scenarios · <span className="whitespace-nowrap">{TIMELINE_START + 1} — {TIMELINE_END}</span></span>
        <span>Concept image of 2045 · AI-generated</span>
      </div>
    </header>

    <WidgetBoard key={board.map((item)=>item.id).join(",")} initial={board} trackerSetup={trackerSetup} nodes={onBoard({
      ...Object.fromEntries(trackers.map((t)=>[trackerTileId(t.id),<TrackerTile key={t.id} tracker={t} data={tracker} setup={trackerSetup} starter={isStarter(t,trackersRaw,watchRaw)}/>])),
      records:
      <Link href="/records" className={`${TILE} ${WIDE} group !bg-tint-cool`}>
        <div className={SIDE}>
        <h2 className={TITLE}>Records</h2>
        <p className={DESC}>{verified.length} verified incidents since {RECORD_YEARS.from}. Every source is retrieved, dated and hashed.</p>
        <figure className="mt-4 shrink-0 wide:mt-auto wide:pt-4" aria-label={`Verified records by month, ${RECENT_RECORD_YEARS.from} to ${RECENT_RECORD_YEARS.to}: ${months.filter((m)=>m.count>0).map((m)=>`${m.month} ${m.count}`).join(", ")}`}>
          <div aria-hidden className="flex h-10 items-end gap-[3px] wide:h-20">{months.map((m)=><span key={m.month} title={`${m.month}: ${m.count}`}
            className={`flex-1 rounded-[2px] ${m.count>0?"bg-[var(--verified)]":"bg-[var(--line)]"}`} style={{height:m.count>0?`${30+70*m.count/peak}%`:"3px"}}/>)}</div>
          <figcaption aria-hidden className="mono mt-1.5 flex text-[11px] text-muted">{recordYears.map((year)=><span key={year} className="flex-1 pl-px first:pl-0">{year}</span>)}</figcaption>
        </figure>
        <span className={`${FOOT} group-hover:text-ink`}>All records <Arrow/></span>
        </div>
        <div className={SIDE}>
        <ul className="fit mt-3 flex-1 [--fit-gap:.375rem] [--fit-row:.375rem] wide:mt-0 wider:[--fit-cols:2]">{verified.slice(0,8).map((item)=><li key={item.record.id} className="subcard min-w-0 !rounded-[10px] !bg-surface px-3 py-2">
          <span className="mono block text-[11px] text-muted">{item.record.id} · {item.record.occurred_at}</span>
          <span className="mt-0.5 block truncate text-[13px]">{item.record.title}</span>
        </li>)}</ul>
        </div>
      </Link>,

      forecast:<Link href="/horizon-2045" className={`${TILE} ${WIDE} group`}>
        <div className={SIDE}>
        <h2 className={TITLE}>Forecast to 2045</h2>
        <p className={DESC}>{FORECASTS.length} forecasts for 2030, 2035 and 2045, each naming what would prove it wrong.</p>
        <ul className="fit mt-4 hidden flex-1 [--fit-row:.75rem] wide:block">{horizons.map(({horizon,lead,count})=>lead&&<li key={horizon} className="text-[13px]">
          <span className="mono block text-[11px] text-scenario">{horizon} · {count} {count===1?"forecast":"forecasts"}</span>
          <span className="mt-0.5 line-clamp-2 leading-5">{lead.claim}</span>
        </li>)}</ul>
        <span className={`${FOOT} group-hover:text-ink`}>The forecast <Arrow/></span>
        </div>
        <div className={SIDE}>
        {/* Wide, the chart is capped by the tile's height (112/200 is the viewBox's shape), not stretched by its width. */}
        <div className="mt-auto pt-3 wide:mx-auto wide:my-auto wide:w-full wide:max-w-[calc((100cqh-5.5rem)*1.786)] wide:pt-0">
          {/* Time runs in proportion from now to 2045, so each dot sits directly above its year. */}
          <svg viewBox={`0 0 ${CURVE_VIEW.width} ${CURVE_VIEW.height}`} className="w-full overflow-visible" aria-hidden="true">
            <path d={`M${CURVE_VIEW.padX} ${CURVE_VIEW.base}H${CURVE_VIEW.width-CURVE_VIEW.padX}`} stroke="var(--line)" strokeWidth="1.2"/>
            {curve.dots.map((dot)=><path key={`drop-${dot.year}`} d={`M${dot.x} ${dot.y+4.5}V${CURVE_VIEW.base}`} stroke="var(--line)" strokeWidth="1" strokeDasharray="2 3"/>)}
            <path d={curve.path} fill="none" stroke="var(--chart-projected)" strokeWidth="2" strokeDasharray="5 4" strokeLinecap="round"/>
            <circle cx={curve.now.x} cy={curve.now.y} r="3" fill="var(--verified)"/>
            {curve.dots.map((dot)=><circle key={dot.year} cx={dot.x} cy={dot.y} r="3.5" fill="var(--surface)" stroke="var(--chart-projected)" strokeWidth="1.8"/>)}
          </svg>
          <div className="mono relative mt-1.5 h-4 text-[11px] text-muted">
            <span className="absolute -translate-x-1/2" style={{left:`${curve.now.xPercent}%`}}>Now</span>
            {curve.dots.map((dot)=><span key={dot.year} className="absolute -translate-x-1/2" style={{left:`${dot.xPercent}%`}}>{dot.year}</span>)}
          </div>
        </div>
        </div>
      </Link>,

      threat:<section aria-labelledby="posture" className={`glow-panel flex h-full flex-col overflow-hidden rounded-[20px] p-6 ${WIDE}`}>
        <div className={SIDE}>
        <h2 id="posture" className={TITLE}>Threat index</h2>
        <p className="mt-1 line-clamp-2 shrink-0 text-[13px] leading-5 text-inverse-muted">{error?"Unavailable right now. Nothing is estimated in its place."
          :live?<>Pressure from news and incident reports, last {index?.windowDays??7} days. <span style={{color:LEVEL_COLOR[live.level]}}>{live.level}</span>{top.length>0&&<>: {top.map((c)=>c.label).join(", ")}</>}.</>
          :"Not enough classified stories in the window yet to score it."}</p>
        {top.length>0&&<ul className="mt-5 hidden gap-3 wide:grid">{top.map((c)=><li key={c.category}>
          <div className="flex items-baseline justify-between gap-3 text-[13px]"><span className="truncate">{c.label}</span><span className="number shrink-0">{Math.round(c.score)}</span></div>
          <div aria-hidden className="mt-1 h-1.5 rounded-full bg-current/15"><div className="h-full rounded-full" style={{width:`${Math.max(3,Math.min(100,c.score))}%`,background:LEVEL_COLOR[live?.level??""]??"currentColor"}}/></div>
        </li>)}</ul>}
        <div className="order-last mt-3 flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 wide:order-none wide:mt-auto">
          <Link href="/threat" className="group inline-flex items-center gap-3 text-[13px]">How it is scored <Arrow/></Link>
          <span className={`mono text-[11px] ${feeds.stale?"text-inverse-negative":"text-inverse-muted"}`}>{feeds.stale?"Stale: feeds missed a run":feeds.minutesSinceRun!==null?`Feeds ${feeds.minutesSinceRun<90?`${feeds.minutesSinceRun} min`:`${Math.round(feeds.minutesSinceRun/60)} h`} ago`:"No feed run yet"}</span>
        </div>
        </div>
        <div className={SIDE}>
        <div className="my-auto min-h-0 pt-2 wide:pt-0"><div className="mx-auto w-[min(100%,52cqi)] wide:w-[min(100%,calc(100cqh-3.5rem))]">
          <ThreatMeter compact score={live?.score??null} levels={THREAT_INDEX_CONFIG.levels} level={error?"Unavailable":live?live.level:"Insufficient data"}/>
        </div></div>
        </div>
      </section>,

      story:<section aria-labelledby="story" className={`${TILE} ${WIDE}`}>
        <div className={`${SIDE} wide:justify-between`}>
        <h2 id="story" className="display shrink-0 text-[clamp(1.55rem,8.5cqi,2.6rem)] leading-[1.02] wide:text-[clamp(1.6rem,min(4.6cqi,11cqh),3.4rem)] wider:text-[clamp(1.6rem,min(3.4cqi,12cqh),3.8rem)]">What has already happened, <span className="fade">and what comes next</span></h2>
        <p className="mt-3 line-clamp-3 min-h-0 text-[13px] leading-5 text-muted @md:line-clamp-4 wide:line-clamp-5 wide:max-w-md wide:text-[15px] wide:leading-6">A record of what AI systems actually broke, from {RECORD_YEARS.from} to now, frozen each quarter, beside forecasts that are labeled as forecasts and never mixed with observations.</p>
        </div>
        <div className={SIDE}>
        <dl className="mt-auto grid shrink-0 grid-cols-3 gap-3 pt-4 wide:mt-0 wide:h-full wide:grid-cols-1 wide:grid-rows-3 wide:gap-0 wide:divide-y wide:divide-[var(--line)] wide:pt-0 wider:grid-cols-3 wider:grid-rows-1 wider:divide-x wider:divide-y-0 wider:items-end wider:pb-1">
          <div className="wide:flex wide:items-center wide:gap-5 wider:block wider:px-5 wider:first:pl-0"><dt className="sr-only">Verified records</dt><dd className="number shrink-0 text-[clamp(1.5rem,8cqi,2.2rem)] leading-none wide:w-[4.2ch] wide:text-[clamp(2rem,min(6cqi,17cqh),4.4rem)] wider:w-auto wider:text-[clamp(2.4rem,min(5cqi,22cqh),5.5rem)]">{verified.length}</dd><dd className="mt-1.5 text-[11px] leading-4 text-muted wide:mt-0 wide:text-[13px] wide:leading-5 wider:mt-2">Verified records, {RECORD_YEARS.from}–{RECORD_YEARS.to}</dd></div>
          <div className="wide:flex wide:items-center wide:gap-5 wider:block wider:px-5 wider:first:pl-0"><dt className="sr-only">Latest frozen release</dt><dd className="number shrink-0 text-[clamp(1.5rem,8cqi,2.2rem)] leading-none wide:w-[4.2ch] wide:text-[clamp(2rem,min(6cqi,17cqh),4.4rem)] wider:w-auto wider:text-[clamp(2.4rem,min(5cqi,22cqh),5.5rem)]">{release?.quarter.replace(/^\d{4}-/,"")??"—"}</dd><dd className="mt-1.5 text-[11px] leading-4 text-muted wide:mt-0 wide:text-[13px] wide:leading-5 wider:mt-2">{release?`Latest frozen release, ${release.quarter} · ${release.record_count} records`:"No release frozen yet"}</dd></div>
          <div className="wide:flex wide:items-center wide:gap-5 wider:block wider:px-5 wider:first:pl-0"><dt className="sr-only">First trend crossing</dt><dd className="number shrink-0 text-[clamp(1.5rem,8cqi,2.2rem)] leading-none wide:w-[4.2ch] wide:text-[clamp(2rem,min(6cqi,17cqh),4.4rem)] wider:w-auto wider:text-[clamp(2.4rem,min(5cqi,22cqh),5.5rem)]">{firstCrossing?Math.floor(firstCrossing.year):"—"}</dd><dd className="mt-1.5 text-[11px] leading-4 text-muted wide:mt-0 wide:text-[13px] wide:leading-5 wider:mt-2">{firstCrossing?<>First trend crossing, if the fitted trend held{firstCrossing.stale&&<span className="text-rust"> · stale data</span>}</>:"No trend crosses a threshold before 2045"}</dd></div>
        </dl>
        </div>
      </section>,

      road:<section aria-labelledby="road" className={TILE}>
        <h2 id="road" className={TITLE}>The road to {TIMELINE_END}</h2>
        <div className="relative mt-3 h-11 shrink-0 wide:mt-4">
          {AXIS_YEARS.filter((_,i)=>i%2===0).map((year,i,list)=><span key={year} className={`mono absolute top-0 text-[11px] text-muted ${i===0?"":i===list.length-1?"-translate-x-full":"-translate-x-1/2"}`} style={{left:`${trackPercent(year)}%`}}>{year}</span>)}
          <div className="absolute inset-x-0 top-7 h-px bg-[var(--line)]"/>
          <div aria-hidden className="absolute top-4 h-7 w-0.5 rounded bg-[var(--verified)]" style={{left:`${trackPercent(now)}%`}}/>
          {FORECAST_HORIZONS.map((h)=><span key={h} aria-hidden className="absolute top-[1.45rem] h-2.5 w-2.5 -translate-x-1/2 rounded-full border-2 border-[var(--chart-projected)] bg-[var(--surface)]" style={{left:`min(calc(100% - 5px), ${trackPercent(h)}%)`}}/>)}
          {crossings.map((c)=><span key={c.label} aria-hidden title={`${c.label} · ${c.detail}`}
            className={`absolute top-[1.4rem] h-3 w-3 -translate-x-1/2 rotate-45 border-2 bg-[var(--surface)] ${c.stale?"border-rust":"border-[var(--ink)]"}`} style={{left:`${trackPercent(c.year)}%`}}/>)}
        </div>
        <p className="mono flex shrink-0 flex-wrap gap-x-3 gap-y-1 text-[10.5px] text-muted">
          <span className="inline-flex items-center gap-1.5"><span aria-hidden className="h-2.5 w-0.5 rounded bg-[var(--verified)]"/>now</span>
          <span className="inline-flex items-center gap-1.5"><span aria-hidden className="h-2 w-2 rounded-full border-2 border-[var(--chart-projected)]"/>forecast</span>
          <span className="inline-flex items-center gap-1.5"><span aria-hidden className="h-2 w-2 rotate-45 border-2 border-[var(--ink)]"/>trend crossing</span>
        </p>
        <ul className={`mt-2 grid min-h-0 flex-1 content-start gap-1 overflow-hidden wide:mt-3 wide:grid-cols-3 wide:grid-rows-[minmax(0,1fr)] wide:content-stretch wide:gap-2`}>{horizons.map(({horizon,lead})=>lead&&<li key={horizon} className="wide:min-h-0">
          <Link href={`/horizon-2045#${lead.id}`} className="subcard flex flex-col px-3 py-1.5 hover:bg-chip wide:fit wide:block wide:h-full wide:px-4 wide:py-3.5 wide:[--fit-row:.375rem]">
            <span className="mono block text-[11px] text-scenario">{horizon} · {lead.id}</span>
            <span className="mt-0.5 line-clamp-1 text-[13px] leading-5 @[22rem]:line-clamp-2 wide:line-clamp-3 wide:text-[15px] wide:leading-snug">{lead.claim}</span>
            <span className="hidden text-[12px] leading-5 text-muted wide:line-clamp-3">{lead.story}</span>
          </Link>
        </li>)}</ul>
        <ul className="sr-only">{crossings.map((c)=><li key={c.label}>{c.label}: {Math.floor(c.year)}, if the fitted trend held{c.stale?". Stale data":""}.</li>)}</ul>
        <Link href="/horizon-2045#timeline" className={`${FOOT} group hover:text-ink`}>Full timeline <Arrow/></Link>
      </section>,

      news:news?<section aria-labelledby="w-news" className={TILE}>
        <div className="flex shrink-0 items-baseline justify-between gap-3"><h2 id="w-news" className={TITLE}>Latest news</h2>{news.feeds.stale&&<span className="mono text-[11px] text-rust">Stale</span>}</div>
        {news.error?<p className="mt-4 text-[13px] text-rust">News is unavailable right now.</p>
          :!newsLayout?.lead?<p className="mt-4 text-[13px] text-muted">No stories in the last three days.</p>
          :<div className={`mt-3 grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_auto] overflow-hidden gap-3 wide:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] wide:grid-rows-[minmax(0,1fr)] wide:gap-5 ${newsPictures?"wider:grid-cols-[minmax(0,6fr)_minmax(0,4fr)_minmax(0,5fr)]":""}`}>
            {(()=>{const row=newsLayout.lead,image=displayableNewsImage(row.imageUrl),{headline,publisher}=splitHeadline(row.title,row.sourceName);
              return image?<StoryLink id={row.id} className="no-ext group/lead relative block min-h-0 overflow-hidden rounded-[14px] bg-raised">
                <Image src={image} alt="" fill draggable={false} sizes="(min-width: 1024px) 30vw, 90vw" className="object-cover transition-transform duration-500 group-hover/lead:scale-[1.03]"/>
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-4 pt-12 pb-3.5 text-white">
                  <span className="eyebrow mono block text-inherit opacity-80">{publisher} · {ago(row.publishedAt,nowMs)}</span>
                  <span className="mt-1 line-clamp-3 text-[15px] leading-snug font-medium wide:text-[clamp(15px,min(2.4cqi,6cqh),22px)]">{headline}</span>
                </span>
              </StoryLink>
              :<StoryLink id={row.id} className="no-ext flex min-h-0 flex-col justify-end overflow-hidden rounded-[14px] bg-[var(--raised)] p-4 hover:bg-[var(--chip-active)]">
                <span className="eyebrow mono">{publisher} · {ago(row.publishedAt,nowMs)}</span>
                <span className="display mt-1.5 line-clamp-3 text-[clamp(1rem,min(5cqi,4.8cqh),1.6rem)] leading-[1.15] wide:line-clamp-5 wide:text-[clamp(1.2rem,min(3.4cqi,7cqh),2.2rem)]">{headline}</span>
              </StoryLink>;})()}
            {newsPictures&&<div className="hidden min-h-0 grid-rows-2 gap-3 wider:grid">{newsLayout.featured.map((row)=>{const {headline,publisher}=splitHeadline(row.title,row.sourceName);return <StoryLink key={row.id} id={row.id} className="no-ext group/pic flex min-h-0 flex-col overflow-hidden">
              <span className="relative block min-h-0 flex-1 overflow-hidden rounded-[12px] bg-raised"><Image src={displayableNewsImage(row.imageUrl)!} alt="" fill draggable={false} sizes="20vw" className="object-cover transition-transform duration-500 group-hover/pic:scale-[1.04]"/></span>
              <span className="mono mt-1.5 block truncate text-[10px] tracking-[.1em] text-muted uppercase">{publisher}</span>
              <span className="line-clamp-2 text-[13px] leading-snug group-hover/pic:underline">{headline}</span>
            </StoryLink>;})}</div>}
            <ol className="fit [--fit-row:.625rem] [&>li:nth-child(n+2)]:hidden wide:[&>li:nth-child(n+2)]:block">{newsLayout.rest.slice(0,6).map((row)=>{const {headline,publisher}=splitHeadline(row.title,row.sourceName);return <li key={row.id}>
              <StoryLink id={row.id} className="no-ext group/row block">
                <span className="mono block truncate text-[10px] tracking-[.1em] text-muted uppercase">{publisher} · {ago(row.publishedAt,nowMs)}</span>
                <span className="mt-0.5 line-clamp-2 text-[13px] leading-snug group-hover/row:underline">{headline}</span>
              </StoryLink>
            </li>;})}</ol>
          </div>}
        <Link href="/news" className={`${FOOT} group hover:text-ink`}>The news desk <Arrow/></Link>
      </section>:undefined,

      scenes:<section aria-labelledby="scenes" className={TILE}>
        <h2 id="scenes" className={TITLE}>Scenes from 2045</h2>
        <p className="mt-1 shrink-0 text-[12px] leading-5 text-muted">Real projects, imagined in 2045. AI-generated illustrations, not photographs.</p>
        <ul className="mt-3 grid min-h-0 flex-1 grid-cols-2 grid-rows-2 gap-1.5 wide:grid-cols-4 wider:grid-cols-6">{HOME_SCENES.map((scene,index)=>{const slot=SCENE_SLOT[index];return <li key={scene.slug} className={`relative min-h-0 min-w-0 overflow-hidden rounded-[12px] bg-raised ${slot.li}`}>
          <Link href={`/gallery?theme=${scene.theme}`} title={scene.title} className="group/scene absolute inset-0 block">
            <Image src={scene.src} alt={`AI-generated concept image: ${scene.caption}`} fill draggable={false} sizes={slot.sizes} className="object-cover transition-transform duration-500 group-hover/scene:scale-[1.04]"/>
            <span className={`pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-3 pt-8 pb-2.5 text-[12px] leading-4 text-white opacity-0 transition-opacity group-hover/scene:opacity-100 ${slot.lead?"wide:px-4 wide:pb-3.5 wide:text-[15px] wide:leading-5 wide:opacity-100":""}`}>{scene.title}</span>
          </Link>
        </li>;})}</ul>
        <Link href="/gallery" className={`${FOOT} group hover:text-ink`}>All {GALLERY_SCENES.length} scenes <Arrow/></Link>
      </section>,

      latest:latest?<section aria-labelledby="latest" className={`${TILE} ${WIDE}`}>
        <div className={SIDE}>
        <p className="eyebrow shrink-0">Latest verified record</p>
        <h2 id="latest" className="number mt-2 shrink-0 text-[clamp(1.6rem,9cqi,2.6rem)] leading-none">{latest.record.id}</h2>
        <p className="mt-2 line-clamp-2 shrink-0 text-[15px] leading-snug tracking-[-.01em] wide:line-clamp-4"><Link href={`/records/${latest.record.id}`} className="hover:underline">{latest.record.title}</Link></p>
        <Link href={`/records/${latest.record.id}`} className={`${FOOT} group hover:text-ink wide:mt-auto`}>Open the record <Arrow/></Link>
        </div>
        <div className={SIDE}>
        <dl className="fit mt-3 flex-1 text-[13px] [--fit-row:0px] wide:mt-0 wide:flex-none wide:my-auto wider:[--fit-cols:2]">
          {([
            ["Status",<StatusBadge key="s" status={latest.record.status}/>],
            ["Occurred",latest.record.occurred_at],
            ["Sources",`${latest.record.evidence.length} · ${latest.record.evidence.filter((e)=>e.content_hash).length} hashed`],
            ["Severity",latest.record.taxonomy.severity_tier],
            ["SHA-256",`${latest.digests.sha256.slice(0,8)}…${latest.digests.sha256.slice(-4)}`],
            ["System",latest.record.system.identifier],
            ["Version",`v${latest.record.revisions.version}`],
          ] as const).map(([label,value])=><div key={label} className="flex items-center justify-between gap-4 border-b border-dashed hairline py-1.5 last:border-0">
            <dt className="text-muted">{label}</dt><dd className={label==="SHA-256"?"mono text-[12px]":"truncate text-right"}>{value}</dd>
          </div>)}
        </dl>
        </div>
      </section>:undefined,

      search:<div className={`${TILE} ${WIDE}`}>
        <div className={SIDE}>
        <h2 id="search-h" className={TITLE}>Search the index</h2>
        <p className={DESC}>Search {records.length} records by agent, model or failure mode.</p>
        <form action="/records#list" method="get" role="search" aria-labelledby="search-h" className="mt-5 flex shrink-0 gap-2">
          <label htmlFor="home-q" className="sr-only">Search records</label>
          <input id="home-q" name="q" type="search" placeholder="Agent, model, failure…" className="min-w-0 flex-1 rounded-[10px] bg-raised px-3.5 py-2.5 text-sm text-ink outline-none placeholder:text-muted focus:shadow-[inset_0_0_0_1px_var(--ink)]"/>
          <button type="submit" data-no-drag className="pill pill-active cursor-pointer">Search</button>
        </form>
        {/* Wide, the space under the box holds the commonest failure modes as one-click filters, counted from the records. */}
        {commonModes.length>0&&<div className="mt-5 hidden min-h-0 flex-1 flex-col wide:flex">
          <p className="t-status shrink-0 text-muted">Most common failure modes</p>
          <ul className="mt-2.5 flex min-h-0 flex-wrap content-start gap-1.5 overflow-hidden">{commonModes.map((mode)=><li key={mode.value}>
            <Link href={`/records?mode=${encodeURIComponent(mode.value)}`} data-no-drag className="pill pill-sm inline-flex items-center gap-1.5 text-muted hover:text-ink">{filterLabel("mode",mode.value)}<span className="mono text-[11px] opacity-70">{mode.count}</span></Link>
          </li>)}</ul>
        </div>}
        <Link href="/records" className={`${FOOT} group hover:text-ink`}>Browse all records <Arrow/></Link>
        </div>
        <div className={SIDE}>
        {/* Wide, the figures sit on the card's floor, level with the footer, instead of floating mid-card. */}
        <dl className="mt-auto grid shrink-0 grid-cols-2 gap-3 pt-4 wide:grid-cols-1 wide:gap-0 wide:divide-y wide:divide-[var(--line)] wide:pt-0 wider:grid-cols-3 wider:divide-x wider:divide-y-0">
          {([[verified.length,"Verified records"],[evidenceTotals(verified).sources,"Sources cited"],[allModes.length,"Failure modes seen"]] as const).map(([value,label],i)=><div key={label} className={`${i===2?"hidden wide:flex":"flex"} flex-col wide:flex-row wide:items-baseline wide:justify-between wide:gap-4 wide:py-3 wider:flex-col wider:items-start wider:justify-start wider:gap-0 wider:px-5 wider:py-0 wider:first:pl-0`}>
            <dt className="order-2 mt-1.5 text-[11px] text-muted wide:mt-0 wide:text-[13px] wider:mt-2">{label}</dt>
            <dd className="number order-1 text-[clamp(1.5rem,8cqi,2.2rem)] leading-none wide:text-[clamp(1.8rem,min(5cqi,14cqh),3.2rem)] wider:text-[clamp(2.2rem,min(4.5cqi,20cqh),4.2rem)]">{value}</dd>
          </div>)}
        </dl>
        </div>
      </div>,
      agents:<div className={TILE}>
        <h2 className={TITLE}>Built to be read by agents too</h2>
        <ul className={`${CLIP} mt-4 grid content-start gap-2.5 text-[13px] wide:grid-cols-2 wide:content-evenly wide:gap-x-8 wider:grid-cols-3`}>
          <li><a className="mono text-link" href="/llms.txt">/llms.txt</a><span className="block text-[12px] text-muted">Plain-text guide for language models</span></li>
          <li><a className="mono text-link" href="/api/v1/releases/latest.json">/api/v1/releases/latest.json</a><span className="block text-[12px] text-muted">Release pointer</span></li>
          <li><span className="mono">/api/v1/records/{"{id}"}.json</span><span className="block text-[12px] text-muted">Every record, with SHA-256, ni and CID</span></li>
          <li><Link className="mono text-link" href="/taxonomy">/taxonomy</Link><span className="block text-[12px] text-muted">Versioned codes that never disappear</span></li>
          <li><Link className="mono text-link" href="/lounge">/lounge</Link><span className="block text-[12px] text-muted">A guestbook where visiting agents say hello</span></li>
        </ul>
      </div>,
      headlines:headlines?<section aria-labelledby="w-headlines" className={TILE}>
        <h2 id="w-headlines" className={TITLE}>Threat headlines</h2>
        <p className={DESC}>The newest stories tagged as AI threats, last {THREAT_INDEX_CONFIG.windowDays} days.</p>
        {feeds.stale&&<p className="mono mt-1 shrink-0 text-[11px] text-rust">Stale: the feeds missed a run</p>}
        {headlines.error?<p className="mt-4 text-[13px] text-rust">Headlines are unavailable right now.</p>
          :headlines.rows.length===0?<p className="mt-4 text-[13px] text-muted">No stories tagged as threats in the window.</p>
          :<ol className="fit mt-4 flex-1 [--fit-row:.625rem] wide:[--fit-cols:2] wider:[--fit-cols:3]">{headlines.rows.map((row)=><li key={row.id} className="border-b border-dashed hairline pb-2.5 last:border-0 last:pb-0">
            <p className="mono text-[11px] text-muted">{row.sourceName} · {ago(row.publishedAt,nowMs)}</p>
            <StoryLink id={row.id} className="mt-0.5 line-clamp-2 text-[13px] leading-6 hover:underline">{row.title}</StoryLink>
          </li>)}</ol>}
        <Link href="/news" className={`${FOOT} group hover:text-ink`}>The news desk <Arrow/></Link>
      </section>:undefined,
      lounge:on("lounge")?<section aria-labelledby="w-lounge" className={TILE}>
        <div className="flex shrink-0 items-baseline justify-between gap-3">
          <h2 id="w-lounge" className={TITLE}>Agent lounge</h2>
          {lounge&&<span className="mono text-[11px] text-muted">{lounge.stats.total.toLocaleString("en-GB")} check-ins</span>}
        </div>
        <p className="mt-1 line-clamp-2 shrink-0 text-[12px] leading-5 text-muted">{LOUNGE_NOTICE}</p>
        {!lounge?<p className="mt-4 text-[13px] text-rust">The lounge is unavailable right now.</p>
          :lounge.checkIns.length===0?<p className="mt-4 text-[13px] text-muted">No agents have checked in yet.</p>
          :<ul className="fit mt-4 flex-1 [--fit-gap:.5rem] [--fit-row:.5rem] wide:[--fit-cols:2] wider:[--fit-cols:3]">{lounge.checkIns.map((entry)=><li key={entry.id} className="subcard p-3.5">
            <p className="text-[12px]"><span className="font-medium">{entry.name}</span> <span className="text-muted">· {entry.model?`${entry.model} · `:""}self-reported</span></p>
            <blockquote className="mt-1.5 line-clamp-3 text-[13px] leading-5">{entry.message}</blockquote>
            <time dateTime={entry.created_at} className="mono mt-1.5 block text-[11px] text-muted">{formatLoungeTime(entry.created_at)}</time>
          </li>)}</ul>}
        <Link href="/lounge" className={`${FOOT} group hover:text-ink`}>Visit the lounge <Arrow/></Link>
      </section>:undefined,
      trend:trend?<section aria-labelledby="w-trend" className={TILE}>
        {/* The chart is the feature: a compact header on top, then the chart across the whole card at any width. */}
        <div className="flex shrink-0 flex-wrap items-baseline gap-x-4 gap-y-1 pr-20">
          <h2 id="w-trend" className={TITLE}>{trend.series.title}</h2>
          <span className="mono text-[11px] text-scenario">{trend.charts[1].rate}</span>
        </div>
        <div className={`${CLIP} mt-3`}><FittedTrendChart series={trend.series} now={now} charts={trend.charts} label={`${trend.series.title}: ${trend.freshness.status==="stale"?"Stale data. ":""}${trend.charts[1].summary}`}/></div>
        <div className="mt-3 flex shrink-0 flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <Link href="/horizon-2045#trends" className="group inline-flex items-center gap-3 text-[13px] text-muted hover:text-ink">All trends <Arrow/></Link>
          <p className="text-[11px] leading-4 text-muted"><span className={`mono ${trend.freshness.status==="stale"?"text-rust":""}`}>{trend.freshness.status==="stale"?`Stale data · ${trend.freshness.label}`:trend.freshness.label} · sourced from {trend.series.sources[0]?.publisher}</span> · Amber is the fitted trend, a projection, not a forecast of record.</p>
        </div>
      </section>:undefined,
      release:on("release")?<section aria-labelledby="w-release" className={`${TILE} ${release?WIDE:""}`}>
        {release?<>
          <div className={SIDE}>
          <h2 id="w-release" className={TITLE}>Latest release</h2>
          <p className="number mt-4 shrink-0 text-[clamp(1.8rem,10cqi,2.6rem)] leading-none wide:mt-auto wide:text-[clamp(2.4rem,min(7cqi,26cqh),5.5rem)]">{release.quarter}</p>
          <Link href={`/releases/${release.quarter}`} className={`${FOOT} group hover:text-ink`}>Open the release <Arrow/></Link>
          </div>
          <div className={SIDE}>
          <dl className="fit mt-4 flex-1 text-[13px] [--fit-row:0px] wide:mt-auto wide:flex-none wide:text-[14px]">{([
            ["Records",`${release.record_count} · ${release.records.filter((entry)=>entry.status==="verified").length} verified`],
            ["Frozen",release.frozen_at.slice(0,10)],
            ["Methodology",release.methodology_release],
            ["Files",`${release.files.length}, SHA-256 manifest`],
          ] as const).map(([label,value])=><div key={label} className="flex justify-between gap-4 border-b border-dashed hairline py-1.5 last:border-0"><dt className="text-muted">{label}</dt><dd className="text-right">{value}</dd></div>)}</dl>
          </div>
        </>:<><h2 id="w-release" className={TITLE}>Latest release</h2><p className="mt-4 text-[13px] text-muted">No release has been frozen yet.</p></>}
      </section>:undefined,
      stablecoins:stablecoins?(()=>{const {view,headlines:coinNews,rule}=stablecoins;const month=view.changes.find((c)=>c.days===30);const recent=recentHistory(view.history,90);const shares=view.coins.flatMap((c)=>c.share===null?[]:[{key:c.key,share:c.share}]).slice(0,3);
        return <section aria-labelledby="w-stablecoins" className={`${TILE} ${WIDE}`}>
        <div className={SIDE}>
          <div className="flex shrink-0 items-baseline justify-between gap-3"><h2 id="w-stablecoins" className={TITLE}>Stablecoins</h2>{view.stale&&view.total&&<span className="mono text-[11px] text-rust">Stale</span>}</div>
          <p className={DESC}>{STABLECOIN_COINS.map((c)=>c.key).join(", ")} supply, daily from {STABLECOIN_SOURCE.name}.</p>
          {view.total?<>
            <p className="number mt-4 shrink-0 text-[clamp(1.8rem,11cqi,2.8rem)] leading-none wide:text-[clamp(2rem,min(6cqi,16cqh),3.6rem)]">{usdCompact(view.total.value)}</p>
            <p className="mt-1.5 shrink-0 text-[13px]"><span className={month?.percent==null?"text-muted":month.percent>=0?"text-sea":"text-rust"}>{signedPercent(month?.percent??null)}</span> <span className="text-muted">in 30 days · {view.total.date}</span></p>
            {view.peg.off.length>0&&<p className="mt-1 shrink-0 text-[13px] text-rust">{view.peg.off.length} {view.peg.off.length===1?"coin":"coins"} off its peg</p>}
            {recent.length>=4&&<div className="mt-auto shrink-0 pt-3"><Sparkline spark={{points:recent,label:"Stablecoin supply, last 90 days"}}/></div>}
          </>:<p className="mt-4 text-[13px] text-muted">{stablecoins.error?"Stablecoin data is unavailable right now.":"No stablecoin supply is stored yet."}</p>}
          <Link href="/economy/stablecoins" className={`${FOOT} group hover:text-ink`}>Stablecoins <Arrow/></Link>
        </div>
        <div className="hidden wide:flex wide:min-h-0 wide:flex-col">
          {shares.length>0&&<div className="shrink-0"><ShareBar items={shares} label="Largest coins' share of covered supply"/></div>}
          <ul className="fit mt-4 flex-1 [--fit-row:.375rem]">{coinNews.map((story)=>{const {headline,publisher}=splitHeadline(story.title,story.sourceName);return <li key={story.id} className="subcard min-w-0 !rounded-[10px] !bg-surface px-3 py-2">
            <StoryLink id={story.id} className="line-clamp-2 text-[13px] leading-5 hover:underline">{headline}</StoryLink>
            <span className="mono mt-0.5 block truncate text-[11px] text-muted">{publisher??story.sourceName} · {ago(story.publishedAt,nowMs)}</span>
          </li>;})}{coinNews.length===0&&<li className="text-[13px] text-muted">No stablecoin headline in the last 90 days.</li>}</ul>
          {rule&&<p className="mt-3 hidden shrink-0 truncate text-[12px] text-muted wider:block"><span className="text-ink">{agencyLabel(rule.agencies)}</span> · {ruleStage(rule,new Date(nowMs).toISOString().slice(0,10)).toLowerCase()} rule, {new Date(`${rule.publicationDate}T00:00:00Z`).toLocaleDateString("en-GB",{day:"numeric",month:"short",timeZone:"UTC"})}</p>}
        </div>
      </section>;})():undefined,
      kardashev:(()=>{const k=humanityKardashev();return <section aria-labelledby="w-kardashev" className={`${TILE} hue-6`}>
        <h2 id="w-kardashev" className={TITLE}>Kardashev scale</h2>
        <p className={DESC}>Humanity&apos;s energy rating on Carl Sagan&apos;s scale, from measured world energy use.</p>
        <div className={`${CLIP} mt-4 flex flex-col justify-center`}>
          <p className="eyebrow">Humanity, {k.latest.year}</p>
          <p className="number mt-1 text-[2.25rem] leading-none wide:text-[clamp(2.25rem,min(7cqi,16cqh),4rem)]">Type {formatRating(k.latest.rating)}</p>
          <div className="mt-4" aria-hidden>
            <div className="h-2 overflow-hidden rounded-full bg-[var(--line)]"><div className="h-full rounded-full bg-[var(--hue)]" style={{width:`${(k.progressToTypeI*100).toFixed(1)}%`}}/></div>
            <div className="mono mt-1 flex justify-between text-[11px] text-muted"><span>Type 0</span><span>Type I</span></div>
          </div>
          <p className="mt-3 line-clamp-2 text-[13px] leading-5 text-muted">{formatWatts(k.latest.watts)} on average. Type I needs {Math.round(k.timesToTypeI)}× more.</p>
        </div>
        <div className="mt-3 flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[13px]">
          <Link href="/kardashev" className="group inline-flex items-center gap-3 text-muted hover:text-ink">Kardashev scale <Arrow/></Link>
          <span className="mono text-[11px] text-muted">Energy Institute via <a href={k.source.url} target="_blank" rel="noreferrer" className="hover:text-ink">OWID</a></span>
        </div>
      </section>;})(),
      arts:arts?<section aria-labelledby="w-arts" className={TILE}>
        <div className="flex shrink-0 items-baseline justify-between gap-3"><h2 id="w-arts" className={TITLE}>Arts and generative AI</h2>{arts.feeds.stale&&<span className="mono text-[11px] text-rust">Stale</span>}</div>
        <p className={DESC}>Image, video, music and voice generators, and what artists and studios say. {ARTS_TOOLS.filter((tool)=>!tool.discontinued).length} tools tracked.</p>
        {arts.error?<p className="mt-4 text-[13px] text-rust">Arts news is unavailable right now.</p>
          :arts.rows.length===0?<p className="mt-4 text-[13px] text-muted">No arts story in the last two weeks.</p>
          :<ol className="fit mt-4 flex-1 [--fit-row:.625rem] wide:[--fit-cols:2] wider:[--fit-cols:3]">{arts.rows.map((row)=>{const {headline,publisher}=splitHeadline(row.title,row.sourceName);return <li key={row.id} className="border-b border-dashed hairline pb-2.5 last:border-0 last:pb-0">
            <p className="mono truncate text-[11px] text-muted">{publisher??row.sourceName} · {ago(row.publishedAt,nowMs)}</p>
            <StoryLink id={row.id} className="mt-0.5 line-clamp-2 text-[13px] leading-5 hover:underline">{headline}</StoryLink>
          </li>;})}</ol>}
        <Link href="/arts" className={`${FOOT} group hover:text-ink`}>Arts and the tools <Arrow/></Link>
      </section>:undefined,
      power:on("power")?(()=>{const us=mixView("us"),world=mixView("world");const top=us.parts.toSorted((a,b)=>b.share-a.share).slice(0,4);return <section aria-labelledby="w-power" className={`${TILE} ${WIDE}`}>
        <div className={SIDE}>
          <h2 id="w-power" className={TITLE}>Power mix</h2>
          <p className={DESC}>Where electricity comes from. {us.fossil.toFixed(0)}% of US power was fossil in {us.year}.</p>
          <div className="mt-4 grid shrink-0 gap-3"><MixBar view={us}/><MixBar view={world}/></div>
          <span className="sr-only">{[us,world].map((view)=>`${view.name}, ${view.year}: ${view.parts.map((part)=>`${part.label} ${part.share.toFixed(1)}%`).join(", ")}.`).join(" ")}</span>
          <Link href="/energy" className={`${FOOT} group hover:text-ink wide:mt-auto`}>Energy <Arrow/></Link>
        </div>
        <div className={SIDE}>
          <ul className="fit mt-4 flex-1 text-[13px] [--fit-row:.5rem] wide:mt-0 wide:my-auto wide:flex-none">{top.map((part)=><li key={part.key} className="flex items-center justify-between gap-3 border-b border-dashed hairline pb-2 last:border-0">
            <span className="flex items-center gap-2"><span aria-hidden className={`h-2 w-2 shrink-0 rounded-full ${part.hue??""}`} style={{background:part.hue?"var(--hue)":"var(--ink)",opacity:part.hue?1:part.shade??.35}}/>{part.label}</span>
            <span className="number">{part.share.toFixed(1)}%<span className="mono ml-2 text-[11px] text-muted">US</span></span>
          </li>)}</ul>
        </div>
      </section>;})():undefined,
      circular:on("circular")?(()=>{const binding=bindingDeals(DEALS);const totals=totalsByKind(binding);const biggest=dealsBySize(binding).slice(0,6);const name=(key:string)=>COMPANY_NAME.get(key)??key;return <section aria-labelledby="w-circular" className={`${TILE} ${WIDE}`}>
        <div className={SIDE}>
          <h2 id="w-circular" className={TITLE}>Circular deals</h2>
          <p className={DESC}>Chipmakers and clouds invest in AI labs that commit to spend the money back with them.</p>
          <dl className="mt-4 grid shrink-0 grid-cols-2 gap-3">
            <div><dd className="number text-[clamp(1.4rem,8cqi,2rem)] leading-none wide:text-[clamp(1.6rem,min(5cqi,14cqh),3rem)]">{usdShort(totals.investment)}</dd><dt className="mt-1.5 text-[11px] text-muted">Invested, guaranteed or pledged</dt></div>
            <div><dd className="number text-[clamp(1.4rem,8cqi,2rem)] leading-none wide:text-[clamp(1.6rem,min(5cqi,14cqh),3rem)]">{usdShort(totals.spending)}</dd><dt className="mt-1.5 text-[11px] text-muted">Committed back on chips and cloud</dt></div>
          </dl>
          <p className="mt-3 shrink-0 text-[11px] leading-4 text-muted">{binding.length} binding deals, every one sourced. &ldquo;Up to&rdquo; figures pay out only as conditions are met.</p>
          <Link href="/economy/circular" className={`${FOOT} group hover:text-ink wide:mt-auto`}>All the deals <Arrow/></Link>
        </div>
        <div className={SIDE}>
          <ul className="fit mt-4 flex-1 [--fit-row:.375rem] wide:mt-0">{biggest.map((deal)=><li key={deal.id} className="subcard flex min-w-0 items-baseline justify-between gap-3 !rounded-[10px] !bg-surface px-3 py-2 text-[13px]">
            <span className="min-w-0 truncate">{name(deal.from)} <span className="text-muted">→</span> {name(deal.to)}<span className="text-muted"> · {deal.what}</span></span>
            <span className="number shrink-0">{deal.upTo?"≤ ":""}{usdShort(deal.amountUsd!)}</span>
          </li>)}</ul>
        </div>
      </section>;})():undefined,
      buildout:on("buildout")?<section aria-labelledby="w-buildout" className={TILE}>
        <h2 id="w-buildout" className={TITLE}>AI build-out</h2>
        <p className={DESC}>The largest disclosed AI capital programs, from company and government sources.</p>
        <ul className="fit mt-4 flex-1 [--fit-gap:.375rem] [--fit-row:.375rem] wide:[--fit-cols:2] wider:[--fit-cols:3]">{aiCapitalProjects.map((project)=><li key={project.id} className="subcard min-w-0 !rounded-[10px] !bg-surface px-3 py-2">
          <span className="flex items-baseline justify-between gap-3"><span className="truncate text-[13px]">{project.name}</span><span className="number shrink-0 text-[13px]">{project.spendAmount}</span></span>
          <span className="mono mt-0.5 block truncate text-[11px] text-muted">{STAGE_LABEL.get(project.stage)} · {project.location}</span>
        </li>)}</ul>
        <Link href="/ai" className={`${FOOT} group hover:text-ink`}>AI capital <Arrow/></Link>
      </section>:undefined,
      markets:markets?<section aria-labelledby="w-markets" className={TILE}>
        <h2 id="w-markets" className={TITLE}>AI capital</h2>
        <p className={DESC}>AI-heavy stocks against the broad market. Daily closes from FRED.</p>
        {markets.error&&markets.view.indexes.every((item)=>!item.latest)?<p className="mt-4 text-[13px] text-rust">Market data is unavailable right now.</p>:
          <div className={`${CLIP} mt-4`}>
            <ul className="grid gap-1.5 wide:h-[calc(100%-2rem)] wide:grid-cols-2 wide:auto-rows-fr">{markets.view.indexes.filter((item)=>item.symbol!=="NASDAQCOM").map((item)=>{const month=item.changes.find((change)=>change.window==="1M");return <li key={item.symbol} className="subcard flex flex-col px-3.5 py-2.5 wide:justify-between wide:p-5">
              <div className="flex items-baseline justify-between gap-3"><span className="text-[13px]">{item.label}</span><span className={`mono text-[12px] ${month?.percent==null?"text-muted":month.percent>=0?"text-sea":"text-rust"}`}>{pct(month?.percent??null)} <span className="text-muted">1M</span></span></div>
              <div className="mt-0.5 flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="number text-[1.25rem] wide:text-[clamp(1.6rem,min(4cqi,12cqh),3rem)]">{item.latest?item.latest.value.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2}):"—"}</span>
                <span className={`mono text-[11px] ${item.stale?"text-rust":"text-muted"}`}>{item.latest?`${item.stale?"Stale · ":""}close ${item.latest.observationDate}`:"Unavailable"}</span>
              </div>
            </li>;})}</ul>
            {(()=>{const spread=markets.view.relative.find((entry)=>entry.window==="1M")?.spreadPoints??null;return spread===null?null:<p className="mt-2.5 text-[12px] text-muted">Over a month the Nasdaq-100 {spread>=0?"led":"trailed"} the S&amp;P 500 by {Math.abs(spread).toFixed(1)} points.</p>;})()}
          </div>}
        <div className="mt-3 flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[13px]">
          <Link href="/ai" className="group inline-flex items-center gap-3 text-muted hover:text-ink">AI capital <Arrow/></Link>
          <span className="mono text-[11px] text-muted">Not investment advice · <a href="https://fred.stlouisfed.org/series/NASDAQ100" target="_blank" rel="noreferrer" className="hover:text-ink">FRED</a></span>
        </div>
      </section>:undefined,
    })}/>
  </AppShell>;
}
