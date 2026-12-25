import type {Metadata} from "next";
import Image from "next/image";
import Link from "next/link";
import {cookies} from "next/headers";
import {JsonLd} from "@/components/frontier/json-ld";
import {WidgetBoard} from "@/components/home/widget-board";
import {TrendChartView} from "@/components/frontier/trend-chart-view";
import {StatusBadge} from "@/components/frontier/status-badge";
import {AppShell} from "@/components/layout/app-shell";
import {LEVEL_COLOR,ThreatMeter} from "@/components/threat/threat-meter";
import {ENTITY_GROUPS,topEntities} from "@/lib/frontier/entities";
import {CURVE_VIEW,forecastCurve} from "@/lib/frontier/forecast-curve";
import {FORECAST_HORIZONS,FORECASTS,forecastsFor} from "@/lib/frontier/forecasts";
import {LOUNGE_NOTICE,formatLoungeTime} from "@/lib/frontier/lounge";
import {listLoungeCheckIns} from "@/lib/frontier/lounge-store";
import {GALLERY_SCENES} from "@/lib/frontier/gallery";
import {filterRecords,latestRecords,latestRelease,recordsByMonth} from "@/lib/frontier/records";
import {SITE_DESCRIPTION,SITE_NAME,absoluteUrl} from "@/lib/frontier/site";
import {CURRENT_TAXONOMY} from "@/lib/frontier/taxonomy";
import {currentTimeMs,decimalYearAt,TIMELINE_END,TIMELINE_START,trackPercent} from "@/lib/frontier/timeline";
import {timelineCrossings} from "@/lib/frontier/trend-data";
import {THREAT_INDEX_CONFIG} from "@/lib/threat/engine";
import {loadThreatHeadlines,loadThreatPosture} from "@/lib/threat/live";
import {loadTracker} from "@/lib/frontier/tracker-live";
import {buildTrendChart} from "@/lib/frontier/trend-chart";
import {trendSeries} from "@/lib/frontier/trend-data";
import {trendFreshness} from "@/lib/frontier/trend-freshness";
import {loadAiIndexView} from "@/lib/markets/ai-index-data";
import {BOARD_COOKIE,parseBoard,type WidgetId} from "@/lib/frontier/widgets";

export const metadata:Metadata={alternates:{canonical:"/"}};
export const dynamic="force-dynamic";

const AXIS_YEARS=[2025,2030,2035,2040,2045];
const HOME_SCENES=["orbit","valley-dome","maglev-hall","robot-caretaker"].map((slug)=>GALLERY_SCENES.find((scene)=>scene.slug===slug)).filter((scene)=>scene!==undefined);
const ago=(iso:string,nowMs:number)=>{const minutes=Math.max(0,Math.round((nowMs-Date.parse(iso))/60000));return minutes<60?`${minutes} min ago`:minutes<48*60?`${Math.round(minutes/60)} h ago`:`${Math.round(minutes/1440)} d ago`;};
const Arrow=()=><span aria-hidden className="mono transition-transform group-hover:translate-x-1">⟶</span>;

export default async function Observatory(){
  const records=latestRecords();
  const verified=filterRecords(records,{status:"verified"});
  const scenarios=filterRecords(records,{era:"era:2045-horizon"});
  const release=latestRelease();
  const board=parseBoard((await cookies()).get(BOARD_COOKIE)?.value);
  const on=(id:WidgetId)=>board.some((item)=>item.id===id);
  const nowMs=currentTimeMs();
  const [{index,feeds,error},headlines,lounge,tracker,markets]=await Promise.all([
    loadThreatPosture(),
    on("headlines")?loadThreatHeadlines(5,new Date(nowMs)):null,
    on("lounge")?listLoungeCheckIns(2).catch(()=>null):null,
    on("tracker")?loadTracker(new Date(nowMs)):null,
    on("markets")?loadAiIndexView(new Date(nowMs)):null,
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
    desktop:buildTrendChart(horizonSeries,{now,width:560,height:300}),mobile:buildTrendChart(horizonSeries,{now,width:360,height:280})}:null;
  const busiest=tracker?topEntities(tracker.activity,5):[];
  const groupTitle=(key:string)=>ENTITY_GROUPS.find((group)=>group.key===key)?.title??key;
  const pct=(value:number|null)=>value===null?"—":`${value>0?"+":value<0?"−":""}${Math.abs(value).toFixed(1)}%`;
  // Only the widgets on this visitor's board are sent to the browser.
  const onBoard=(nodes:Partial<Record<WidgetId,React.ReactNode>>)=>Object.fromEntries(Object.entries(nodes).filter(([id])=>on(id as WidgetId))) as Partial<Record<WidgetId,React.ReactNode>>;
  const months=recordsByMonth(verified,2025,2026);
  const peak=Math.max(1,...months.map((m)=>m.count));

  return <AppShell active="home" overlay>
    <JsonLd data={{"@context":"https://schema.org","@type":"Dataset",name:SITE_NAME,description:SITE_DESCRIPTION,url:absoluteUrl("/"),isAccessibleForFree:true,
      creator:{"@type":"Organization",name:SITE_NAME},temporalCoverage:"2024/2045",keywords:["AI incidents","technology risk","agents","provenance","forecasting"],
      distribution:[{"@type":"DataDownload",encodingFormat:"application/json",contentUrl:absoluteUrl("/api/v1/releases/latest.json")}]}}/>

    {/* Full-bleed hero over an AI-generated 2045 concept image (labelled as such). The navigation floats
        over the top of it; the text and controls pin dark colours so they read in both themes. */}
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

    <WidgetBoard initial={board} nodes={onBoard({
      records:
      <Link href="/records" className="card group flex min-h-[23rem] min-w-0 flex-col overflow-hidden !bg-tint-cool p-6 md:p-7">
        <h2 className="text-xl tracking-[-.02em]">Records</h2>
        <p className="mt-1.5 max-w-xs text-[13px] leading-5 text-muted">{verified.length} verified incidents. Every source is retrieved, dated and hashed.</p>
        <figure className="mt-auto pt-8" aria-label={`Verified records by month, 2025 to 2026: ${months.filter((m)=>m.count>0).map((m)=>`${m.month} ${m.count}`).join(", ")}`}>
          <div aria-hidden className="flex h-12 items-end gap-[3px]">{months.map((m)=><span key={m.month} title={`${m.month}: ${m.count}`}
            className={`flex-1 rounded-[2px] ${m.count>0?"bg-[var(--verified)]":"bg-[var(--line)]"}`} style={{height:m.count>0?`${30+70*m.count/peak}%`:"3px"}}/>)}</div>
          <figcaption aria-hidden className="mono mt-1.5 grid grid-cols-2 text-[11px] text-muted"><span>2025</span><span className="pl-px">2026</span></figcaption>
        </figure>
        <ul className="mt-4 grid min-w-0 gap-1.5">{verified.slice(0,3).map((item)=><li key={item.record.id} className="subcard min-w-0 !rounded-[10px] !bg-surface px-3.5 py-2.5">
          <span className="mono block text-[11px] text-muted">{item.record.id} · {item.record.occurred_at}</span>
          <span className="mt-0.5 block truncate text-[13px]">{item.record.title}</span>
        </li>)}</ul>
        <span className="mt-4 inline-flex items-center gap-3 text-[13px] text-muted group-hover:text-ink">All records <Arrow/></span>
      </Link>,

      forecast:<Link href="/horizon-2045" className="card group flex min-h-[23rem] flex-col p-6 md:p-7">
        <h2 className="text-xl tracking-[-.02em]">Forecast to 2045</h2>
        <p className="mt-1.5 max-w-xs text-[13px] leading-5 text-muted">{FORECASTS.length} forecasts for 2030, 2035 and 2045, each naming what would prove it wrong.</p>
        <div className="mt-auto pt-8">
          {/* Time runs in proportion from now to 2045, so each dot sits directly above its year. */}
          <svg viewBox={`0 0 ${CURVE_VIEW.width} ${CURVE_VIEW.height}`} className="w-full overflow-visible" aria-hidden="true">
            <path d={`M${CURVE_VIEW.padX} ${CURVE_VIEW.base}H${CURVE_VIEW.width-CURVE_VIEW.padX}`} stroke="var(--line)" strokeWidth="1.2"/>
            {curve.dots.map((dot)=><path key={`drop-${dot.year}`} d={`M${dot.x} ${dot.y+4.5}V${CURVE_VIEW.base}`} stroke="var(--line)" strokeWidth="1" strokeDasharray="2 3"/>)}
            <path d={curve.path} fill="none" stroke="var(--chart-projected)" strokeWidth="2" strokeDasharray="5 4" strokeLinecap="round"/>
            <circle cx={curve.now.x} cy={curve.now.y} r="3" fill="var(--verified)"/>
            {curve.dots.map((dot)=><circle key={dot.year} cx={dot.x} cy={dot.y} r="3.5" fill="var(--surface)" stroke="var(--chart-projected)" strokeWidth="1.8"/>)}
          </svg>
          <div className="mono relative mt-2 h-4 text-[11px] text-muted">
            <span className="absolute -translate-x-1/2" style={{left:`${curve.now.xPercent}%`}}>Now</span>
            {curve.dots.map((dot)=><span key={dot.year} className="absolute -translate-x-1/2" style={{left:`${dot.xPercent}%`}}>{dot.year}</span>)}
          </div>
        </div>
        <span className="mt-4 inline-flex items-center gap-3 text-[13px] text-muted group-hover:text-ink">The forecast <Arrow/></span>
      </Link>,

      threat:<section aria-labelledby="posture" className="glow-panel flex min-h-[23rem] flex-col rounded-[20px] p-6 md:p-7">
        <h2 id="posture" className="text-xl tracking-[-.02em]">Threat index</h2>
        <p className="mt-1.5 text-[13px] leading-5 text-inverse-muted">{error?"Unavailable right now. Nothing is estimated in its place."
          :live?<>Pressure from news and incident reports, last {index?.windowDays??7} days. <span style={{color:LEVEL_COLOR[live.level]}}>{live.level}</span>{top.length>0&&<>: {top.map((c)=>c.label).join(", ")}</>}.</>
          :"Not enough classified stories in the window yet to score it."}</p>
        <div className="my-auto pt-4"><div className="mx-auto max-w-[15rem]">
          <ThreatMeter score={live?.score??null} levels={THREAT_INDEX_CONFIG.levels} level={error?"Unavailable":live?live.level:"Insufficient data"}/>
        </div></div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <Link href="/threat" className="group inline-flex items-center gap-3 text-[13px]">How it is scored <Arrow/></Link>
          <span className={`mono text-[11px] ${feeds.stale?"text-inverse-negative":"text-inverse-muted"}`}>{feeds.stale?"Stale: feeds missed a run":feeds.minutesSinceRun!==null?`Feeds ${feeds.minutesSinceRun<90?`${feeds.minutesSinceRun} min`:`${Math.round(feeds.minutesSinceRun/60)} h`} ago`:"No feed run yet"}</span>
        </div>
      </section>,

      story:<section aria-labelledby="story" className="card grid gap-10 p-6 md:grid-cols-[1.4fr_1fr] md:p-12">
      <div>
        <h2 id="story" className="display max-w-xl text-[clamp(1.9rem,3.6vw,3rem)]">What has already happened, <span className="fade">and what comes next</span></h2>
        <p className="mt-5 max-w-md text-[15px] leading-7 text-muted">A record of what AI systems actually broke in 2025 and 2026, frozen each quarter, beside forecasts that are labelled as forecasts and never mixed with observations.</p>
      </div>
      <dl className="grid content-start gap-7">
        <div><dt className="sr-only">Verified records</dt><dd className="number text-[2.6rem] leading-none">{verified.length}</dd><dd className="mt-1.5 text-[13px] text-muted">Verified records, 2025–2026</dd></div>
        <div><dt className="sr-only">Latest frozen release</dt><dd className="number text-[2.6rem] leading-none">{release?.quarter??"None yet"}</dd><dd className="mt-1.5 text-[13px] text-muted">{release?`Latest frozen release · ${release.record_count} records · SHA-256 manifest`:"Latest frozen release"}</dd></div>
        <div><dt className="sr-only">First trend crossing</dt><dd className="number text-[2.6rem] leading-none">{firstCrossing?Math.floor(firstCrossing.year):"—"}</dd><dd className="mt-1.5 text-[13px] text-muted">{firstCrossing?<>First trend crossing, if the fitted trend held. {firstCrossing.label}{firstCrossing.stale&&<span className="text-rust"> · stale data</span>}</>:"No trend crosses a threshold before 2045"}</dd></div>
      </dl>
    </section>,

      road:<section aria-labelledby="road" className="card p-6 md:p-10">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h2 id="road" className="text-xl tracking-[-.02em]">The road to {TIMELINE_END}</h2>
        <Link href="/horizon-2045#timeline" className="group inline-flex items-center gap-3 text-[13px] text-muted hover:text-ink">Full timeline <Arrow/></Link>
      </div>
      <div className="relative mt-8 h-14">
        {AXIS_YEARS.map((year,i)=><span key={year} className={`mono absolute top-0 text-[11px] text-muted ${i===0?"":i===AXIS_YEARS.length-1?"-translate-x-full":"-translate-x-1/2"}`} style={{left:`${trackPercent(year)}%`}}>{year}</span>)}
        <div className="absolute inset-x-0 top-8 h-px bg-[var(--line)]"/>
        <div aria-hidden className="absolute top-5 h-7 w-0.5 rounded bg-[var(--verified)]" style={{left:`${trackPercent(now)}%`}}/>
        {FORECAST_HORIZONS.map((h)=><span key={h} aria-hidden className="absolute top-[1.8rem] h-2.5 w-2.5 -translate-x-1/2 rounded-full border-2 border-[var(--chart-projected)] bg-[var(--surface)]" style={{left:`min(calc(100% - 5px), ${trackPercent(h)}%)`}}/>)}
        {crossings.map((c)=><span key={c.label} aria-hidden title={`${c.label} · ${c.detail}`}
          className={`absolute top-[1.75rem] h-3 w-3 -translate-x-1/2 rotate-45 border-2 bg-[var(--surface)] ${c.stale?"border-rust":"border-[var(--ink)]"}`} style={{left:`${trackPercent(c.year)}%`}}/>)}
      </div>
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="hidden h-10 w-full md:block" aria-hidden="true">
        {horizons.map(({horizon},i)=>{const x=Math.min(99.7,trackPercent(horizon));const cx=(i+.5)/horizons.length*100;
          return <path key={horizon} d={`M${x} 0V18H${cx}V40`} fill="none" stroke="var(--line)" strokeWidth="1.2" vectorEffect="non-scaling-stroke"/>;})}
      </svg>
      <ul className="mt-4 grid gap-2 md:mt-0 md:grid-cols-3">{horizons.map(({horizon,lead,count})=>lead&&<li key={horizon}>
        <Link href={`/horizon-2045#${lead.id}`} className="subcard flex h-full flex-col p-5 hover:bg-chip">
          <span className="mono text-[11px] text-scenario">{horizon} · {lead.id}</span>
          <span className="mt-2 text-[15px] leading-snug">{lead.claim}</span>
          <span className="mt-auto pt-4 text-[12px] text-muted">{count>1?`+${count-1} more for ${horizon}`:"Forecast"}</span>
        </Link>
      </li>)}</ul>
      <p className="mt-5 flex flex-wrap gap-x-5 gap-y-1.5 text-[12px] text-muted">
        <span className="inline-flex items-center gap-2"><span aria-hidden className="h-3 w-0.5 rounded bg-[var(--verified)]"/>Now</span>
        <span className="inline-flex items-center gap-2"><span aria-hidden className="h-2.5 w-2.5 rounded-full border-2 border-[var(--chart-projected)]"/>Forecast horizon</span>
        <Link href="/horizon-2045#trends" className="inline-flex items-center gap-2 hover:text-ink"><span aria-hidden className="h-2.5 w-2.5 rotate-45 border-2 border-[var(--ink)]"/><span><span className="text-link">Trend crossings</span>, if the fitted trend held</span></Link>
      </p>
      <ul className="sr-only">{crossings.map((c)=><li key={c.label}>{c.label}: {Math.floor(c.year)}, if the fitted trend held{c.stale?". Stale data":""}.</li>)}</ul>
    </section>,

      scenes:<section aria-labelledby="scenes" className="card p-6 md:p-10">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <div>
          <h2 id="scenes" className="text-xl tracking-[-.02em]">Scenes from 2045</h2>
          <p className="mt-1.5 text-[13px] text-muted">Imagined places at the end of the forecast. AI-generated concept images, not photographs.</p>
        </div>
        <Link href="/gallery" className="group inline-flex items-center gap-3 text-[13px] text-muted hover:text-ink">All {GALLERY_SCENES.length} scenes <Arrow/></Link>
      </div>
      <ul className="mt-6 grid grid-cols-2 gap-2 @3xl:grid-cols-4">{HOME_SCENES.map((scene)=><li key={scene.slug}>
        <Link href={`/gallery?theme=${scene.theme}`} className="group block">
          <span className="relative block aspect-[4/5] overflow-hidden rounded-[14px] bg-raised">
            <Image src={scene.src} alt={`AI-generated concept image: ${scene.caption}`} fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"/>
          </span>
          <span className="mt-2.5 block text-[13px] leading-snug group-hover:text-ink">{scene.title}</span>
        </Link>
      </li>)}</ul>
    </section>,

      latest:latest?<section aria-labelledby="latest" className="card grid gap-8 p-6 md:grid-cols-[1.25fr_auto_1fr] md:items-center md:gap-12 md:p-10">
      <div>
        <p className="eyebrow">Latest verified record</p>
        <h2 id="latest" className="number mt-4 text-[clamp(2.2rem,4vw,3.2rem)] leading-none">{latest.record.id}</h2>
        <p className="mt-4 text-lg leading-snug tracking-[-.015em]"><Link href={`/records/${latest.record.id}`} className="hover:underline">{latest.record.title}</Link></p>
        <p className="mt-3 line-clamp-3 max-w-xl text-sm leading-6 text-muted">{latest.record.summary}</p>
      </div>
      <svg viewBox="0 0 48 48" className="hidden h-24 w-24 md:block" aria-hidden="true">
        <path d="M6 40H42" stroke="var(--ink)" strokeWidth="1.6" strokeLinecap="round"/>
        <path d="M6 40C22 40 24 8 42 8" fill="none" stroke="var(--verified)" strokeWidth="2.2" strokeLinecap="round"/>
      </svg>
      <div>
        <dl className="text-[13px]">
          {([
            ["Status",<StatusBadge key="s" status={latest.record.status}/>],
            ["Occurred",latest.record.occurred_at],
            ["Severity",latest.record.taxonomy.severity_tier],
            ["System",latest.record.system.identifier],
            ["Sources",`${latest.record.evidence.length} · ${latest.record.evidence.filter((e)=>e.content_hash).length} hashed`],
            ["Version",`v${latest.record.revisions.version}`],
            ["SHA-256",`${latest.digests.sha256.slice(0,8)}…${latest.digests.sha256.slice(-4)}`],
          ] as const).map(([label,value])=><div key={label} className="flex items-center justify-between gap-4 border-b border-dashed hairline py-2 last:border-0">
            <dt className="text-muted">{label}</dt><dd className={label==="SHA-256"?"mono text-[12px]":"text-right"}>{value}</dd>
          </div>)}
        </dl>
        <Link href={`/records/${latest.record.id}`} className="group mt-4 inline-flex items-center gap-3 text-[13px] text-muted hover:text-ink">Open the record <Arrow/></Link>
      </div>
    </section>:undefined,


      search:<div className="card p-6 md:p-10">
        <h2 id="search-h" className="text-xl tracking-[-.02em]">Search the index</h2>
        <form action="/records" method="get" role="search" aria-labelledby="search-h" className="mt-5 flex gap-2">
          <label htmlFor="home-q" className="sr-only">Search records</label>
          <input id="home-q" name="q" type="search" placeholder="Agent, model, failure mode…" className="min-w-0 flex-1 rounded-[10px] bg-raised px-4 py-2.5 text-sm text-ink outline-none placeholder:text-muted focus:shadow-[inset_0_0_0_1px_var(--ink)]"/>
          <button type="submit" className="pill pill-active cursor-pointer">Search</button>
        </form>
      </div>,
      agents:<div className="card p-6 md:p-10">
        <h2 className="text-xl tracking-[-.02em]">Built to be read by agents too</h2>
        <ul className="mt-5 space-y-2 text-sm">
          <li><a className="mono text-link" href="/llms.txt">/llms.txt</a> <span className="text-muted">plain-text guide for language models</span></li>
          <li><a className="mono text-link" href="/api/v1/releases/latest.json">/api/v1/releases/latest.json</a> <span className="text-muted">release pointer</span></li>
          <li><span className="mono">/api/v1/records/{"{id}"}.json</span> <span className="text-muted">every record, with SHA-256, ni and CID</span></li>
          <li><Link className="mono text-link" href="/taxonomy">/taxonomy</Link> <span className="text-muted">versioned codes that never disappear</span></li>
          <li><Link className="mono text-link" href="/lounge">/lounge</Link> <span className="text-muted">a guestbook where visiting agents say hello</span></li>
        </ul>
      </div>,
      headlines:headlines?<section aria-labelledby="w-headlines" className="card flex flex-col p-6 md:p-7">
        <h2 id="w-headlines" className="text-xl tracking-[-.02em]">Threat headlines</h2>
        <p className="mt-1.5 text-[13px] leading-5 text-muted">The newest stories tagged as AI threats, last {THREAT_INDEX_CONFIG.windowDays} days.{feeds.stale&&<span className="text-rust"> Stale: the feeds missed a run.</span>}</p>
        {headlines.error?<p className="mt-5 text-[13px] text-rust">Headlines are unavailable right now.</p>
          :headlines.rows.length===0?<p className="mt-5 text-[13px] text-muted">No stories tagged as threats in the window.</p>
          :<ol className="mt-5 grid gap-3">{headlines.rows.map((row)=><li key={row.id} className="border-b border-dashed hairline pb-3 last:border-0 last:pb-0">
            <p className="mono text-[11px] text-muted">{row.sourceName} · {ago(row.publishedAt,nowMs)}</p>
            <a href={row.url} target="_blank" rel="noreferrer" className="mt-1 block text-[14px] leading-6 hover:underline">{row.title} <span aria-hidden>↗</span></a>
          </li>)}</ol>}
        <Link href="/news" className="group mt-auto inline-flex items-center gap-3 pt-5 text-[13px] text-muted hover:text-ink">The news desk <Arrow/></Link>
      </section>:undefined,
      lounge:on("lounge")?<section aria-labelledby="w-lounge" className="card flex flex-col p-6 md:p-7">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="w-lounge" className="text-xl tracking-[-.02em]">Agent lounge</h2>
          {lounge&&<span className="mono text-[11px] text-muted">{lounge.stats.total.toLocaleString("en-GB")} check-ins</span>}
        </div>
        <p className="mt-1.5 text-[12px] leading-5 text-muted">{LOUNGE_NOTICE}</p>
        {!lounge?<p className="mt-5 text-[13px] text-rust">The lounge is unavailable right now.</p>
          :lounge.checkIns.length===0?<p className="mt-5 text-[13px] text-muted">No agents have checked in yet.</p>
          :<ul className="mt-5 grid gap-2">{lounge.checkIns.map((entry)=><li key={entry.id} className="subcard p-4">
            <p className="text-[13px]"><span className="font-medium">{entry.name}</span> <span className="text-muted">· {entry.model?`${entry.model} · `:""}self-reported</span></p>
            <blockquote className="mt-2 text-[14px] leading-6">{entry.message}</blockquote>
            <time dateTime={entry.created_at} className="mono mt-2 block text-[11px] text-muted">{formatLoungeTime(entry.created_at)}</time>
          </li>)}</ul>}
        <Link href="/lounge" className="group mt-auto inline-flex items-center gap-3 pt-5 text-[13px] text-muted hover:text-ink">Visit the lounge <Arrow/></Link>
      </section>:undefined,
      tracker:tracker?<section aria-labelledby="w-tracker" className="card flex flex-col p-6 md:p-7">
        <h2 id="w-tracker" className="text-xl tracking-[-.02em]">In the news</h2>
        <p className="mt-1.5 text-[13px] leading-5 text-muted">Named most in {tracker.storyCount.toLocaleString("en-GB")} headlines, last {tracker.windowDays} days. Mentions, not sentiment.{tracker.feeds.stale&&<span className="text-rust"> Stale: the feeds missed a run.</span>}</p>
        {tracker.error?<p className="mt-5 text-[13px] text-rust">The tracker is unavailable right now.</p>
          :busiest.length===0?<p className="mt-5 text-[13px] text-muted">No tracked names in this week&apos;s headlines.</p>
          :<ol className="mt-5 grid gap-3">{busiest.map((item)=><li key={item.entity.slug}>
            <div className="flex items-baseline justify-between gap-3 text-[13px]"><span>{item.entity.name} <span className="text-muted">· {groupTitle(item.entity.group)}</span></span><span className="mono text-[11px] text-muted">{item.count} {item.count===1?"story":"stories"}</span></div>
            <div aria-hidden className="mt-1.5 h-1.5 rounded-full bg-[var(--line)]"><div className="h-full rounded-full bg-[var(--ink)]" style={{width:`${Math.max(4,100*item.count/busiest[0].count)}%`}}/></div>
          </li>)}</ol>}
        <Link href="/tracker" className="group mt-auto inline-flex items-center gap-3 pt-5 text-[13px] text-muted hover:text-ink">The tracker <Arrow/></Link>
      </section>:undefined,
      trend:trend?<section aria-labelledby="w-trend" className="card flex flex-col p-6 md:p-7">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="w-trend" className="text-xl tracking-[-.02em]">{trend.series.title}</h2>
          <span className="mono text-[11px] text-scenario">{trend.desktop.rate}</span>
        </div>
        <p className={`mono mt-1.5 text-[11px] ${trend.freshness.status==="stale"?"text-rust":"text-muted"}`}>{trend.freshness.status==="stale"?`Stale data · ${trend.freshness.label}`:trend.freshness.label} · sourced from {trend.series.sources[0]?.publisher}</p>
        <div className="mt-4"><TrendChartView desktop={trend.desktop} mobile={trend.mobile} label={`${trend.series.title}: ${trend.freshness.status==="stale"?"Stale data. ":""}${trend.desktop.summary}`}/></div>
        <p className="mt-3 text-[12px] leading-5 text-muted">Teal points are sourced observations; amber is the fitted trend, a projection, not a forecast of record.</p>
        <Link href="/horizon-2045#trends" className="group mt-auto inline-flex items-center gap-3 pt-4 text-[13px] text-muted hover:text-ink">All trends <Arrow/></Link>
      </section>:undefined,
      release:on("release")?<section aria-labelledby="w-release" className="card flex flex-col p-6 md:p-7">
        <h2 id="w-release" className="text-xl tracking-[-.02em]">Latest release</h2>
        {release?<>
          <p className="number mt-5 text-[2.4rem] leading-none">{release.quarter}</p>
          <dl className="mt-5 text-[13px]">{([
            ["Records",`${release.record_count} · ${release.records.filter((entry)=>entry.status==="verified").length} verified`],
            ["Frozen",release.frozen_at.slice(0,10)],
            ["Methodology",release.methodology_release],
            ["Files",`${release.files.length}, SHA-256 manifest`],
          ] as const).map(([label,value])=><div key={label} className="flex justify-between gap-4 border-b border-dashed hairline py-2 last:border-0"><dt className="text-muted">{label}</dt><dd className="text-right">{value}</dd></div>)}</dl>
          <Link href={`/releases/${release.quarter}`} className="group mt-auto inline-flex items-center gap-3 pt-5 text-[13px] text-muted hover:text-ink">Open the release <Arrow/></Link>
        </>:<p className="mt-5 text-[13px] text-muted">No release has been frozen yet.</p>}
      </section>:undefined,
      markets:markets?<section aria-labelledby="w-markets" className="card flex flex-col p-6 md:p-7">
        <h2 id="w-markets" className="text-xl tracking-[-.02em]">AI capital</h2>
        <p className="mt-1.5 text-[13px] leading-5 text-muted">AI-heavy stocks against the broad market. Daily closes from FRED. Index levels only, not investment advice.</p>
        {markets.error&&markets.view.indexes.every((item)=>!item.latest)?<p className="mt-5 text-[13px] text-rust">Market data is unavailable right now.</p>:<>
          <ul className="mt-5 grid gap-2">{markets.view.indexes.filter((item)=>item.symbol!=="NASDAQCOM").map((item)=>{const month=item.changes.find((change)=>change.window==="1M");return <li key={item.symbol} className="subcard p-3.5">
            <div className="flex items-baseline justify-between gap-3"><span className="text-[13px]">{item.label}</span><span className={`mono text-[12px] ${month?.percent==null?"text-muted":month.percent>=0?"text-sea":"text-rust"}`}>{pct(month?.percent??null)} <span className="text-muted">1M</span></span></div>
            <div className="mt-1 flex items-baseline justify-between gap-3">
              <span className="number text-[1.35rem]">{item.latest?item.latest.value.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2}):"—"}</span>
              <span className={`mono text-[11px] ${item.stale?"text-rust":"text-muted"}`}>{item.latest?`${item.stale?"Stale · ":""}close ${item.latest.observationDate}`:"Unavailable"}</span>
            </div>
          </li>;})}</ul>
          {(()=>{const spread=markets.view.relative.find((entry)=>entry.window==="1M")?.spreadPoints??null;return spread===null?null:<p className="mt-3 text-[12px] text-muted">Over a month the Nasdaq-100 {spread>=0?"led":"trailed"} the S&amp;P 500 by {Math.abs(spread).toFixed(1)} points.</p>;})()}
        </>}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5 text-[13px]">
          <Link href="/ai" className="group inline-flex items-center gap-3 text-muted hover:text-ink">AI capital <Arrow/></Link>
          <a href="https://fred.stlouisfed.org/series/NASDAQ100" target="_blank" rel="noreferrer" className="mono text-[11px] text-muted hover:text-ink">FRED source ↗</a>
        </div>
      </section>:undefined,
    })}/>
  </AppShell>;
}
