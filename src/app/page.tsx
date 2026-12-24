import type {Metadata} from "next";
import Link from "next/link";
import {ForecastCard} from "@/components/frontier/forecast-card";
import {JsonLd} from "@/components/frontier/json-ld";
import {RecordRow} from "@/components/frontier/record-row";
import {AppShell} from "@/components/layout/app-shell";
import {FORECAST_HORIZONS,forecastsFor} from "@/lib/frontier/forecasts";
import {filterRecords,latestRecords,latestRelease} from "@/lib/frontier/records";
import {SITE_DESCRIPTION,SITE_NAME,absoluteUrl} from "@/lib/frontier/site";
import {CURRENT_TAXONOMY} from "@/lib/frontier/taxonomy";
import {THREAT_INDEX_CONFIG} from "@/lib/threat/engine";
import {loadThreatPosture} from "@/lib/threat/live";
import {LEVEL_COLOR,ThreatMeter} from "@/components/threat/threat-meter";

export const metadata:Metadata={alternates:{canonical:"/"}};
export const dynamic="force-dynamic";

const ERAS=["2026",...FORECAST_HORIZONS.map(String)] as const;
type Era=(typeof ERAS)[number];

export default async function Observatory({searchParams}:{searchParams:Promise<{era?:string|string[]}>}){
  const raw=(await searchParams).era;
  const requested=Array.isArray(raw)?raw[0]:raw;
  const era:Era=(ERAS as readonly string[]).includes(requested??"")?requested as Era:"2026";
  const records=latestRecords();
  const verified=filterRecords(records,{status:"verified"});
  const scenarios=filterRecords(records,{era:"era:2045-horizon"});
  const release=latestRelease();
  const {index,feeds,error}=await loadThreatPosture();
  const forecasts=era==="2026"?[]:forecastsFor({horizon:Number(era)});
  const live=index?.status==="live"&&index.score!==null?index:null;
  const top=live?.components.toSorted((a,b)=>b.score-a.score).slice(0,3)??[];

  return <AppShell active="home">
    <JsonLd data={{"@context":"https://schema.org","@type":"Dataset",name:SITE_NAME,description:SITE_DESCRIPTION,url:absoluteUrl("/"),isAccessibleForFree:true,
      creator:{"@type":"Organization",name:SITE_NAME},temporalCoverage:"2024/2045",keywords:["AI incidents","technology risk","agents","provenance","forecasting"],
      distribution:[{"@type":"DataDownload",encodingFormat:"application/json",contentUrl:absoluteUrl("/api/v1/releases/latest.json")}]}}/>

    <header className="px-1 pt-14 pb-16 md:pt-28 md:pb-24">
      <p className="eyebrow">Observatory · {verified.length} verified records · {scenarios.length} scenarios · taxonomy {CURRENT_TAXONOMY.version}</p>
      <h1 className="display mt-6 max-w-6xl text-[clamp(2.5rem,6.2vw,5.6rem)]">
        <span className="dim">A public record of</span> how technology risk drifts<span className="dim">, from what agents broke in 2026 to</span> the web of 2045.
      </h1>
      <div className="mt-10 flex flex-wrap items-center gap-x-10 gap-y-4">
        <Link href="/horizon-2045" className="group inline-flex items-center gap-4 text-lg text-link">Read the forecast to 2045 <span aria-hidden className="mono transition-transform group-hover:translate-x-1">⟶</span></Link>
        <Link href="/records" className="inline-flex items-center gap-4 text-lg text-muted hover:text-ink">Browse the records <span aria-hidden className="mono">⟶</span></Link>
      </div>
    </header>

    <section aria-labelledby="posture" className="glow-panel grid items-center gap-8 rounded-2xl px-6 py-10 md:px-10 md:py-12 lg:grid-cols-[1fr_minmax(0,22rem)]">
      <div>
        <p className="eyebrow">Live threat posture · last {index?.windowDays??7} days</p>
        <h2 id="posture" className="display mt-4 text-[clamp(2rem,4vw,3.4rem)]">{live?<>The AI Threat Index is <span style={{color:LEVEL_COLOR[live.level]}}>{live.level.toLowerCase()}</span></>:"The AI Threat Index"}</h2>
        <p className="mt-4 max-w-xl leading-7 text-muted">{error?"Threat data is unavailable right now. Nothing is estimated in its place."
          :live?`Daily pressure from news, incident reports and official sources. Hottest right now: ${top.map((component)=>component.label).join(", ")}.`
          :"Not enough classified stories in the window yet to score the index."}</p>
        <div className="mt-7 flex flex-wrap items-center gap-x-8 gap-y-3">
          <Link href="/threat" className="group inline-flex items-center gap-3 text-link">See how it is scored <span aria-hidden className="mono transition-transform group-hover:translate-x-1">⟶</span></Link>
          <Link href="/news" className="inline-flex items-center gap-3 text-muted hover:text-ink">Stories behind it <span aria-hidden className="mono">⟶</span></Link>
        </div>
        <p className={`mono mt-6 text-[11px] ${feeds.stale?"text-inverse-negative":"text-muted"}`}>{feeds.stale?"Stale: news feeds have missed a scheduled run":feeds.minutesSinceRun!==null?`Feeds updated ${feeds.minutesSinceRun<90?`${feeds.minutesSinceRun} min`:`${Math.round(feeds.minutesSinceRun/60)} h`} ago`:"No completed feed run"}</p>
      </div>
      <ThreatMeter score={live?.score??null} levels={THREAT_INDEX_CONFIG.levels} level={error?"Unavailable":live?live.level:"Insufficient data"}/>
    </section>

    <section aria-label="Index status" className="grid gap-2 md:grid-cols-2">
      <Link href="/records" className="card flex gap-4 p-6 hover:shadow-[inset_0_0_0_1px_var(--muted)]">
        <span aria-hidden className="marker marker-verified"/>
        <span className="min-w-0 flex-1">
          <span className="eyebrow block">Record index</span>
          <span className="mt-3 flex items-baseline gap-3"><span className="number text-5xl">{verified.length}</span><span className="text-lg">verified</span></span>
          <span className="mt-2 block text-[13px] leading-5 text-muted">Each cites sources with retrieval times and content hashes. Plus <span className="text-scenario">{scenarios.length} labelled 2045 scenarios</span>.</span>
        </span>
      </Link>
      <Link href="/releases" className="card flex gap-4 p-6 hover:shadow-[inset_0_0_0_1px_var(--muted)]">
        <span aria-hidden className={`marker ${release?"marker-verified":""}`}/>
        <span className="min-w-0 flex-1">
          <span className="eyebrow block">Latest frozen release</span>
          {release?<>
            <span className="mt-3 flex items-baseline gap-3"><span className="number text-5xl">{release.quarter}</span></span>
            <span className="mt-2 block text-[13px] leading-5 text-muted">{release.record_count} records · frozen {release.frozen_at.slice(0,10)} · SHA-256 manifest</span>
          </>:<span className="mt-3 block text-sm leading-6 text-muted">No quarter has been frozen yet. Records are citable by version now; a frozen bundle with a SHA-256 manifest follows each quarter.</span>}
        </span>
      </Link>
    </section>

    <section className="pt-20" aria-labelledby="eras">
      <div className="flex flex-wrap items-end justify-between gap-6 border-t hairline pt-8">
        <div><h2 id="eras" className="display text-[clamp(1.8rem,3.4vw,2.8rem)]">{era==="2026"?"What has already happened":`What we expect by ${era}`}</h2>
          <p className="mt-3 max-w-xl leading-7 text-muted">{era==="2026"?"The baseline: verified incidents from 2025 and 2026.":"Forecasts, not observations. Each names its signals and what would prove it wrong."}</p></div>
        <nav aria-label="Choose an era" className="flex gap-1 rounded-lg p-1 shadow-[inset_0_0_0_1px_var(--line)]">
          {ERAS.map((value)=><Link key={value} href={value==="2026"?"/":`/?era=${value}`} scroll={false} aria-current={era===value?"true":undefined}
            className={`mono rounded-md px-3 py-1.5 text-[13px] ${era===value?"bg-ink text-canvas":"text-muted hover:text-ink"}`}>{value}</Link>)}
        </nav>
      </div>
      <div className="mt-6 grid gap-2">
        {era==="2026"?verified.slice(0,6).map((item)=><RecordRow key={item.record.id} record={item.record}/>)
          :forecasts.map((forecast)=><ForecastCard key={forecast.id} forecast={forecast}/>)}
        {era==="2045"&&<Link href="/records?era=era%3A2045-horizon" className="card flex items-center justify-between gap-4 p-5 text-sm hover:shadow-[inset_0_0_0_1px_var(--muted)]"><span><span className="text-scenario">{scenarios.length} scenario records</span> <span className="text-muted">model 2045 incidents in the same format as real ones.</span></span><span aria-hidden className="mono">⟶</span></Link>}
      </div>
    </section>

    <section className="pt-20" aria-labelledby="search-h">
      <div className="grid gap-8 border-t hairline pt-8 md:grid-cols-2">
        <div>
          <h2 id="search-h" className="display text-[clamp(1.8rem,3.4vw,2.8rem)]">Search the index</h2>
          <form action="/records" method="get" role="search" className="mt-6 flex gap-2">
            <label htmlFor="home-q" className="sr-only">Search records</label>
            <input id="home-q" name="q" type="search" placeholder="Agent, model, failure mode…" className="min-w-0 flex-1 rounded-lg bg-surface px-4 py-2.5 text-sm text-ink shadow-[inset_0_0_0_1px_var(--line)] outline-none placeholder:text-muted focus:shadow-[inset_0_0_0_1px_var(--ink)]"/>
            <button type="submit" className="pill pill-active cursor-pointer">Search</button>
          </form>
        </div>
        <div>
          <h2 className="eyebrow">Built to be read by agents too</h2>
          <ul className="mt-4 space-y-2 text-sm">
            <li><a className="mono text-link" href="/llms.txt">/llms.txt</a> <span className="text-muted">plain-text guide for language models</span></li>
            <li><a className="mono text-link" href="/api/v1/releases/latest.json">/api/v1/releases/latest.json</a> <span className="text-muted">release pointer</span></li>
            <li><span className="mono">/api/v1/records/{"{id}"}.json</span> <span className="text-muted">every record, with SHA-256, ni and CID</span></li>
            <li><Link className="mono text-link" href="/taxonomy">/taxonomy</Link> <span className="text-muted">versioned codes that never disappear</span></li>
          </ul>
        </div>
      </div>
    </section>
  </AppShell>;
}
