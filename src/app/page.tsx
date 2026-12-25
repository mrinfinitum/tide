import type {Metadata} from "next";
import Image from "next/image";
import Link from "next/link";
import {JsonLd} from "@/components/frontier/json-ld";
import {StatusBadge} from "@/components/frontier/status-badge";
import {AppShell} from "@/components/layout/app-shell";
import {LEVEL_COLOR,ThreatMeter} from "@/components/threat/threat-meter";
import {FORECAST_HORIZONS,FORECASTS,forecastsFor} from "@/lib/frontier/forecasts";
import {GALLERY_SCENES} from "@/lib/frontier/gallery";
import {filterRecords,latestRecords,latestRelease,recordsByMonth} from "@/lib/frontier/records";
import {SITE_DESCRIPTION,SITE_NAME,absoluteUrl} from "@/lib/frontier/site";
import {CURRENT_TAXONOMY} from "@/lib/frontier/taxonomy";
import {currentTimeMs,decimalYearAt,TIMELINE_END,TIMELINE_START,trackPercent} from "@/lib/frontier/timeline";
import {timelineCrossings} from "@/lib/frontier/trend-data";
import {THREAT_INDEX_CONFIG} from "@/lib/threat/engine";
import {loadThreatPosture} from "@/lib/threat/live";

export const metadata:Metadata={alternates:{canonical:"/"}};
export const dynamic="force-dynamic";

const AXIS_YEARS=[2025,2030,2035,2040,2045];
const HOME_SCENES=["orbit","valley-dome","maglev-hall","robot-caretaker"].map((slug)=>GALLERY_SCENES.find((scene)=>scene.slug===slug)).filter((scene)=>scene!==undefined);
const Arrow=()=><span aria-hidden className="mono transition-transform group-hover:translate-x-1">⟶</span>;

export default async function Observatory(){
  const records=latestRecords();
  const verified=filterRecords(records,{status:"verified"});
  const scenarios=filterRecords(records,{era:"era:2045-horizon"});
  const release=latestRelease();
  const {index,feeds,error}=await loadThreatPosture();
  const live=index?.status==="live"&&index.score!==null?index:null;
  const top=live?.components.toSorted((a,b)=>b.score-a.score).slice(0,3)??[];
  const nowMs=currentTimeMs();
  const now=decimalYearAt(nowMs);
  const crossings=timelineCrossings(nowMs);
  const firstCrossing=crossings[0];
  const horizons=FORECAST_HORIZONS.map((horizon)=>{const items=forecastsFor({horizon});return {horizon,lead:items[0],count:items.length};});
  const latest=verified[0];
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

    <section aria-label="Explore" className="grid gap-2 md:grid-cols-3">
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
      </Link>

      <Link href="/horizon-2045" className="card group flex min-h-[23rem] flex-col p-6 md:p-7">
        <h2 className="text-xl tracking-[-.02em]">Forecast to 2045</h2>
        <p className="mt-1.5 max-w-xs text-[13px] leading-5 text-muted">{FORECASTS.length} forecasts for 2030, 2035 and 2045, each naming what would prove it wrong.</p>
        <div className="mt-auto pt-8">
          <svg viewBox="0 0 200 90" className="w-full" aria-hidden="true">
            <path d="M0 84H200" stroke="var(--line)" strokeWidth="1.2"/>
            <path d="M0 84C80 84 96 14 200 14" fill="none" stroke="var(--chart-projected)" strokeWidth="2" strokeDasharray="5 4" strokeLinecap="round"/>
            {[{x:42,y:74},{x:95,y:40},{x:196,y:14}].map((dot)=><circle key={dot.x} cx={dot.x} cy={dot.y} r="3.5" fill="var(--surface)" stroke="var(--chart-projected)" strokeWidth="1.8"/>)}
          </svg>
          <div className="mono mt-2 flex justify-between text-[11px] text-muted"><span>Now</span>{FORECAST_HORIZONS.map((h)=><span key={h}>{h}</span>)}</div>
        </div>
        <span className="mt-4 inline-flex items-center gap-3 text-[13px] text-muted group-hover:text-ink">The forecast <Arrow/></span>
      </Link>

      <section aria-labelledby="posture" className="glow-panel flex min-h-[23rem] flex-col rounded-[20px] p-6 md:p-7">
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
      </section>
    </section>

    <section aria-labelledby="story" className="card grid gap-10 p-6 md:grid-cols-[1.4fr_1fr] md:p-12">
      <div>
        <h2 id="story" className="display max-w-xl text-[clamp(1.9rem,3.6vw,3rem)]">What has already happened, <span className="fade">and what comes next</span></h2>
        <p className="mt-5 max-w-md text-[15px] leading-7 text-muted">A record of what AI systems actually broke in 2025 and 2026, frozen each quarter, beside forecasts that are labelled as forecasts and never mixed with observations.</p>
      </div>
      <dl className="grid content-start gap-7">
        <div><dt className="sr-only">Verified records</dt><dd className="number text-[2.6rem] leading-none">{verified.length}</dd><dd className="mt-1.5 text-[13px] text-muted">Verified records, 2025–2026</dd></div>
        <div><dt className="sr-only">Latest frozen release</dt><dd className="number text-[2.6rem] leading-none">{release?.quarter??"None yet"}</dd><dd className="mt-1.5 text-[13px] text-muted">{release?`Latest frozen release · ${release.record_count} records · SHA-256 manifest`:"Latest frozen release"}</dd></div>
        <div><dt className="sr-only">First trend crossing</dt><dd className="number text-[2.6rem] leading-none">{firstCrossing?Math.floor(firstCrossing.year):"—"}</dd><dd className="mt-1.5 text-[13px] text-muted">{firstCrossing?<>First trend crossing, if the fitted trend held. {firstCrossing.label}{firstCrossing.stale&&<span className="text-rust"> · stale data</span>}</>:"No trend crosses a threshold before 2045"}</dd></div>
      </dl>
    </section>

    <section aria-labelledby="road" className="card p-6 md:p-10">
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
    </section>

    <section aria-labelledby="scenes" className="card p-6 md:p-10">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <div>
          <h2 id="scenes" className="text-xl tracking-[-.02em]">Scenes from 2045</h2>
          <p className="mt-1.5 text-[13px] text-muted">Imagined places at the end of the forecast. AI-generated concept images, not photographs.</p>
        </div>
        <Link href="/gallery" className="group inline-flex items-center gap-3 text-[13px] text-muted hover:text-ink">All {GALLERY_SCENES.length} scenes <Arrow/></Link>
      </div>
      <ul className="mt-6 grid grid-cols-2 gap-2 md:grid-cols-4">{HOME_SCENES.map((scene)=><li key={scene.slug}>
        <Link href={`/gallery?theme=${scene.theme}`} className="group block">
          <span className="relative block aspect-[4/5] overflow-hidden rounded-[14px] bg-raised">
            <Image src={scene.src} alt={`AI-generated concept image: ${scene.caption}`} fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"/>
          </span>
          <span className="mt-2.5 block text-[13px] leading-snug group-hover:text-ink">{scene.title}</span>
        </Link>
      </li>)}</ul>
    </section>

    {latest&&<section aria-labelledby="latest" className="card grid gap-8 p-6 md:grid-cols-[1.25fr_auto_1fr] md:items-center md:gap-12 md:p-10">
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
    </section>}

    <section aria-label="Search and machine access" className="grid gap-2 md:grid-cols-2">
      <div className="card p-6 md:p-10">
        <h2 id="search-h" className="text-xl tracking-[-.02em]">Search the index</h2>
        <form action="/records" method="get" role="search" aria-labelledby="search-h" className="mt-5 flex gap-2">
          <label htmlFor="home-q" className="sr-only">Search records</label>
          <input id="home-q" name="q" type="search" placeholder="Agent, model, failure mode…" className="min-w-0 flex-1 rounded-[10px] bg-raised px-4 py-2.5 text-sm text-ink outline-none placeholder:text-muted focus:shadow-[inset_0_0_0_1px_var(--ink)]"/>
          <button type="submit" className="pill pill-active cursor-pointer">Search</button>
        </form>
      </div>
      <div className="card p-6 md:p-10">
        <h2 className="text-xl tracking-[-.02em]">Built to be read by agents too</h2>
        <ul className="mt-5 space-y-2 text-sm">
          <li><a className="mono text-link" href="/llms.txt">/llms.txt</a> <span className="text-muted">plain-text guide for language models</span></li>
          <li><a className="mono text-link" href="/api/v1/releases/latest.json">/api/v1/releases/latest.json</a> <span className="text-muted">release pointer</span></li>
          <li><span className="mono">/api/v1/records/{"{id}"}.json</span> <span className="text-muted">every record, with SHA-256, ni and CID</span></li>
          <li><Link className="mono text-link" href="/taxonomy">/taxonomy</Link> <span className="text-muted">versioned codes that never disappear</span></li>
          <li><Link className="mono text-link" href="/lounge">/lounge</Link> <span className="text-muted">a guestbook where visiting agents say hello</span></li>
        </ul>
      </div>
    </section>
  </AppShell>;
}
