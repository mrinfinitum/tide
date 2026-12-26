import type {Metadata} from "next";
import Image from "next/image";
import Link from "next/link";
import {ForecastCard} from "@/components/frontier/forecast-card";
import {HorizonTimeline} from "@/components/frontier/horizon-timeline";
import {TrendSection} from "@/components/frontier/trend-section";
import {RecordRow} from "@/components/frontier/record-row";
import {AppShell} from "@/components/layout/app-shell";
import {PageHero} from "@/components/layout/page-hero";
import {FeedGrid,FeedStatus} from "@/components/future/feed-grid";
import {mixSources} from "@/lib/future-feed/format";
import {loadFutureFeed} from "@/lib/future-feed/live";
import {GALLERY_SCENES} from "@/lib/frontier/gallery";
import {FORECAST_HORIZONS,FORECAST_THEMES,chapterHue,FORECAST_TOPICS,SIGNALS,TOPIC_LABELS,forecastsFor,signalsByMaturity,type ForecastTopic} from "@/lib/frontier/forecasts";
import {filterRecords,latestRecords} from "@/lib/frontier/records";
import {currentTimeMs,decimalYearAt} from "@/lib/frontier/timeline";
import {TREND_SERIES,timelineCrossings} from "@/lib/frontier/trend-data";

export const metadata:Metadata={
  title:"Forecast to 2045",
  description:"How the web changes from 2026 to 2045: delegation to agents, portable identity and proof, metered machine traffic, and what breaks first. Every forecast names its present-day signals and what would prove it wrong.",
  alternates:{canonical:"/horizon-2045"},
};

// One AI-generated concept image per chapter, from the Scenes from 2045 gallery. Illustrations, not evidence.
const CHAPTER_SCENE:Record<string,string>={delegation:"robot-caretaker",identity:"photonic-chip",infrastructure:"desert-compute",breakage:"arctic-datacenter"};
const scene=(slug:string)=>GALLERY_SCENES.find((item)=>item.slug===slug);
const HERO_SCENE=scene("ring-city");

const isTopic=(value:string|undefined):value is ForecastTopic=>FORECAST_TOPICS.includes(value as ForecastTopic);

// Page views may refresh the 2045 feed after the response is sent (see lib/future-feed/live.ts).
export const maxDuration=60;

export default async function HorizonPage({searchParams}:{searchParams:Promise<{topic?:string|string[]}>}){
  const raw=(await searchParams).topic;
  const topic=isTopic(Array.isArray(raw)?raw[0]:raw)?(Array.isArray(raw)?raw[0]:raw) as ForecastTopic:undefined;
  const all=forecastsFor({topic});
  const verified=filterRecords(latestRecords(),{status:"verified"});
  const scenarios=filterRecords(latestRecords(),{era:"era:2045-horizon"});
  const nowMs=currentTimeMs();
  const now=decimalYearAt(nowMs);
  const chapterCount=FORECAST_THEMES.filter((theme)=>all.some((forecast)=>forecast.theme===theme.key)).length;
  const themeTitle=(key:string)=>FORECAST_THEMES.find((theme)=>theme.key===key)?.title??key;
  const feed=topic?null:await loadFutureFeed({limit:90,now:new Date(nowMs)});
  const feedAsOf=feed?Date.parse(feed.asOf):nowMs;

  return <AppShell active="horizon">
    <PageHero tone="amber" eyebrow="Forecast · 2026 → 2045" title="Forecast to 2045"
      lede={<p>How the web changes as agents start negotiating for people and proof outlives the servers it came from. Each forecast names its signals and what would prove it wrong. Predictions, not observations.</p>}
      stats={[{value:all.length,label:topic?`${TOPIC_LABELS[topic]} forecasts`:"Forecasts"},{value:chapterCount,label:"Chapters"},{value:SIGNALS.length,label:"Sourced signals"}]}
      actions={<nav aria-label="Filter forecasts by topic" className="flex flex-wrap gap-1.5">
        <Link href="/horizon-2045" aria-current={!topic?"true":undefined} className={`pill !py-1 !text-[12px] ${!topic?"pill-active":"text-muted"}`}>All topics</Link>
        {FORECAST_TOPICS.map((key)=><Link key={key} href={`/horizon-2045?topic=${key}`} aria-current={topic===key?"true":undefined} className={`pill !py-1 !text-[12px] ${topic===key?"pill-active":"text-muted"}`}>{TOPIC_LABELS[key]}</Link>)}
      </nav>}
      visual={HERO_SCENE&&<figure>
        <div className="relative aspect-[16/10] overflow-hidden rounded-2xl ring-1 ring-white/10">
          <Image src={HERO_SCENE.src} alt={`AI-generated concept image: ${HERO_SCENE.caption}`} fill loading="eager" sizes="(min-width: 1024px) 42vw, 92vw" className="object-cover"/>
          <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-4 pt-10 pb-3 text-[13px] text-white">{HERO_SCENE.title}</span>
        </div>
        <figcaption className="mono mt-2 text-[11px] text-inverse-muted">Concept image · AI-generated · <Link href="/gallery" className="underline hover:text-white">all 2045 scenes</Link></figcaption>
      </figure>}/>

    {topic&&<section aria-labelledby="filtered" className="glow-panel glow-amber mt-2 rounded-[20px] px-6 py-6 md:px-10">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="filtered" className="text-xl tracking-[-.02em]">{TOPIC_LABELS[topic]}: {all.length} {all.length===1?"forecast":"forecasts"} in {chapterCount} {chapterCount===1?"chapter":"chapters"}</h2>
        <Link href="/horizon-2045" className="pill !py-1 !text-[12px]">Show all topics <span aria-hidden>×</span></Link>
      </div>
      <ol className="mt-4 grid gap-2 md:grid-cols-2">{all.map((forecast)=><li key={forecast.id}><a href={`#${forecast.id}`} className="flex gap-3 rounded-xl bg-white/[.06] p-3 ring-1 ring-white/10 hover:bg-white/[.1]">
        <span className="mono shrink-0 text-[12px] text-[#f2b33d]">{forecast.id}</span><span className="text-[14px] leading-snug">{forecast.claim}</span>
      </a></li>)}</ol>
    </section>}

    <section className="pt-10" aria-labelledby="timeline">
      <h2 id="timeline" className="section-title mb-4">Timeline · 2025 → 2045</h2>
      <HorizonTimeline forecasts={all} now={now} crossings={topic?[]:timelineCrossings(nowMs)}/>
      <details className="mt-2 card p-5">
        <summary className="cursor-pointer text-sm text-muted">Timeline as a table</summary>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <caption className="sr-only">Forecasts by horizon year, chapter and confidence</caption>
            <thead><tr className="border-b hairline"><th scope="col" className="eyebrow py-2 pr-4 font-medium">ID</th><th scope="col" className="eyebrow py-2 pr-4 font-medium">By</th><th scope="col" className="eyebrow py-2 pr-4 font-medium">Chapter</th><th scope="col" className="eyebrow py-2 pr-4 font-medium">Forecast</th><th scope="col" className="eyebrow py-2 font-medium">Signals</th></tr></thead>
            <tbody>{all.map((forecast)=><tr key={forecast.id} className="border-b hairline last:border-0">
              <td className="mono py-2 pr-4 text-[12px]"><a className="text-link" href={`#${forecast.id}`}>{forecast.id}</a></td>
              <td className="mono py-2 pr-4 text-[12px]">{forecast.horizon}</td>
              <td className="py-2 pr-4 text-muted">{themeTitle(forecast.theme)}</td>
              <td className="py-2 pr-4">{forecast.claim}</td>
              <td className="py-2 text-muted">{forecast.confidence}</td>
            </tr>)}</tbody>
          </table>
        </div>
      </details>
    </section>

    {feed&&<section className="pt-16" aria-labelledby="live-feed">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-t hairline pt-8">
        <div><h2 id="live-feed" className="display text-[clamp(1.7rem,3vw,2.6rem)]">The future, as people picture it now</h2><p className="mt-3 max-w-2xl leading-7 text-muted">A live feed of concept art, renders and photos of tomorrow&apos;s machines, from NASA, Wikimedia Commons and Mastodon hashtags like #solarpunk. Each picture belongs to its maker and links to where it was posted.</p><div className="mt-2"><FeedStatus lastRunAt={feed.lastRun?.completedAt??null} stale={feed.stale} asOfMs={feedAsOf}/></div></div>
        <Link href="/horizon-2045/feed" className="pill">See the whole feed →</Link>
      </div>
      {feed.error?<p className="card p-6 text-muted">{feed.error}</p>:feed.items.length===0?<p className="card p-6 text-muted">The first pictures are being gathered. They appear here within a few minutes.</p>:<FeedGrid items={mixSources(feed.items,12)} asOfMs={feedAsOf}/>}
    </section>}

    {!topic&&<section className="pt-16" aria-labelledby="trends">
      <div className="mb-6 grid gap-3 border-t hairline pt-8 md:grid-cols-[6rem_1fr]">
        <p className="mono text-[13px] text-muted">Trends</p>
        <div><h2 id="trends" className="display text-[clamp(1.7rem,3vw,2.6rem)]">Where the curves point</h2><p className="mt-3 max-w-2xl leading-7 text-muted">Four sourced series, each fitted and extended to 2045. <span className="text-verified">Teal</span> is what was measured; <span className="text-scenario">amber</span> is where the fitted trend goes if nothing changes. Trends bend, so read the projections as a scale, not a schedule.</p></div>
      </div>
      <TrendSection series={TREND_SERIES} now={now} nowMs={nowMs}/>
    </section>}

    {!topic&&<section className="pt-10" aria-label="A page in 2045">
      <Link href="/horizon-2045/pages" className="card group flex flex-wrap items-center justify-between gap-4 px-6 py-6 transition-colors hover:bg-raised md:px-12">
        <span><span className="eyebrow block">Concept renders · fictional</span><span className="mt-1 block text-xl tracking-[-.02em] md:text-2xl">A page in 2045</span><span className="mt-1 block text-sm text-muted">What an ordinary web page might look like if the forecasts hold.</span></span>
        <span aria-hidden className="text-2xl text-muted transition-transform group-hover:translate-x-1">→</span>
      </Link>
    </section>}

    {FORECAST_THEMES.map((theme)=>{
      const items=all.filter((forecast)=>forecast.theme===theme.key);
      if(!items.length)return null;
      return <section key={theme.key} className="pt-16" aria-labelledby={`theme-${theme.key}`}>
        {(()=>{const image=scene(CHAPTER_SCENE[theme.key]);return <div className={`card hue-glow mb-2 grid items-center gap-6 overflow-hidden p-6 md:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,.9fr)] ${chapterHue(theme.key)}`}>
          <div className="min-w-0">
            <div className="flex items-end gap-5"><p aria-hidden className="number hue-text text-[clamp(3.2rem,6vw,5.5rem)] leading-[.8] tracking-[-.05em]">{theme.number}</p><p className="eyebrow inline-flex items-center gap-2 pb-1"><span className="hue-dot h-2 w-2 rounded-full"/>Chapter {theme.number} · {items.length} {items.length===1?"forecast":"forecasts"}</p></div>
            <h2 id={`theme-${theme.key}`} className="display mt-5 text-[clamp(1.7rem,3vw,2.6rem)]">{theme.title}</h2>
            <p className="mt-3 max-w-2xl leading-7 text-muted">{theme.summary}</p>
            <ul className="mt-5 flex flex-wrap gap-1.5">{items.map((forecast)=><li key={forecast.id}><a href={`#${forecast.id}`} className="pill !py-1 !text-[12px] text-muted hover:text-ink"><span className="mono hue-text">{forecast.id}</span> by {forecast.horizon}</a></li>)}</ul>
          </div>
          {image&&<figure className="min-w-0">
            <div className="relative aspect-[16/10] overflow-hidden rounded-[14px] bg-raised"><Image src={image.src} alt={`AI-generated concept image: ${image.caption}`} fill sizes="(min-width: 1024px) 40vw, 92vw" className="object-cover"/></div>
            <figcaption className="mono mt-2 text-[11px] text-muted">{image.title} · concept image, AI-generated</figcaption>
          </figure>}
        </div>;})()}
        <div className="grid gap-2 lg:grid-cols-2">{items.map((forecast)=><ForecastCard key={forecast.id} forecast={forecast}/>)}</div>
      </section>;
    })}

    {!topic&&<section className="pt-16" aria-labelledby="scenarios">
      <div className="mb-6 border-t hairline pt-8"><h2 id="scenarios" className="display text-[clamp(1.7rem,3vw,2.6rem)]">Scenario records</h2><p className="mt-3 max-w-2xl leading-7 text-muted">Modelled 2045 incidents written in the same record format as real ones, so analysts can test what the taxonomy would need to capture. Nothing in them has happened.</p></div>
      <div className="grid gap-2 lg:grid-cols-2">{scenarios.map((item)=><RecordRow key={item.record.id} record={item.record}/>)}</div>
    </section>}

    <section className="pt-16" aria-labelledby="signals">
      <div className="mb-6 border-t hairline pt-8"><h2 id="signals" className="display text-[clamp(1.7rem,3vw,2.6rem)]">Signals</h2><p className="mt-3 max-w-2xl leading-7 text-muted">The present-day evidence behind the forecasts, each labelled by how settled it is. Only W3C Recommendations and NIST standards count as established.</p></div>
      <div className="space-y-10">{signalsByMaturity().map((group)=><section key={group.maturity} aria-labelledby={`signals-${group.maturity}`}>
        <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h3 id={`signals-${group.maturity}`} className={`text-lg tracking-[-.01em] ${group.maturity==="established"||group.maturity==="law"?"text-verified":""}`}>{group.label}</h3>
          <span className="mono text-[11px] text-muted">{group.signals.length} {group.signals.length===1?"signal":"signals"}</span>
          <p className="basis-full max-w-2xl text-sm leading-6 text-muted">{group.note}</p>
        </div>
        <ul className="grid gap-2 lg:grid-cols-2">{group.signals.map((signal)=><li key={signal.key} id={`signal-${signal.key}`} className="card flex scroll-mt-24 flex-col p-5 target:outline-2 target:outline-offset-2 target:outline-[var(--ink)]/50 md:p-6">
          <p className="text-[13px] text-muted">{signal.publisher} · {signal.published}</p>
          <a href={signal.uri} target="_blank" rel="noreferrer" className="mt-1 text-[17px] leading-snug tracking-[-.01em] hover:underline">{signal.title} <span aria-hidden className="text-muted">↗</span></a>
          <p className="mt-2 max-w-prose text-[15px] leading-7 text-muted">{signal.shows}</p>
          <p className="mono mt-auto pt-4 text-[10.5px] text-muted/70" title={`SHA-256 ${signal.content_hash}`}>Retrieved {signal.retrieved_at.slice(0,10)} · sha256 {signal.content_hash.slice(0,10)}…</p>
        </li>)}</ul>
      </section>)}</div>
    </section>
  </AppShell>;
}
