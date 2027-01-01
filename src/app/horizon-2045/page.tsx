import type {Metadata} from "next";
import Image from "next/image";
import Link from "next/link";
import {CONFIDENCE,ForecastCard} from "@/components/frontier/forecast-card";
import {HorizonTimeline} from "@/components/frontier/horizon-timeline";
import {TrendSection} from "@/components/frontier/trend-section";
import {RecordRow} from "@/components/frontier/record-row";
import {AppShell} from "@/components/layout/app-shell";
import {PageHero} from "@/components/layout/page-hero";
import {CountdownDial} from "@/components/frontier/countdown-dial";
import {GALLERY_SCENES} from "@/lib/frontier/gallery";
import {forecastArt} from "@/lib/frontier/forecast-art";
import {FORECASTS,FORECAST_HORIZONS,FORECAST_THEMES,chapterHue,FORECAST_TOPICS,SIGNALS,TOPIC_LABELS,forecastsFor,signalsByMaturity,type ForecastTopic} from "@/lib/frontier/forecasts";
import {filterRecords,latestRecords} from "@/lib/frontier/records";
import {currentTimeMs,decimalYearAt,incidentMarks} from "@/lib/frontier/timeline";
import {TREND_SERIES,timelineCrossings} from "@/lib/frontier/trend-data";
import {pageMetadata} from "@/lib/frontier/seo";
import {OUTSIDE_KIND_LABELS,outsideForecastsByYear} from "@/lib/frontier/outside-forecasts";
import {signalFor} from "@/lib/frontier/forecasts";
import {JsonLd} from "@/components/frontier/json-ld";
import {YearSlider} from "@/components/frontier/year-slider";
import {yearViews} from "@/lib/frontier/year-view";
import {RADAR} from "@/lib/frontier/radar";
import {SIGHTINGS_CHECKED,earlySignsSummary,sightingDate,watchViews} from "@/lib/frontier/early-signs";
import {essayDate} from "@/lib/columns/featured-essays";
import {sectionGraph} from "@/lib/frontier/structured-data";
import {CardMotion,SHUFFLE} from "@/components/ui/card-shuffle";

export const metadata:Metadata=pageMetadata({title:"Forecast to 2045",description:"How the web changes from 2026 to 2045: agents, portable identity and proof, metered machine traffic. Each forecast names its signals and what would disprove it.",path:"/horizon-2045"});

// One AI-generated concept image per chapter, from the Scenes from 2045 gallery. Illustrations, not evidence.
const CHAPTER_SCENE:Record<string,string>={delegation:"robot-caretaker",identity:"photonic-chip",infrastructure:"desert-compute",breakage:"arctic-datacenter",automation:"compute-hall"};
const scene=(slug:string)=>GALLERY_SCENES.find((item)=>item.slug===slug);
const HERO_SCENE=scene("ring-city");

// Reading order: the answer first, then the reasoning, then the evidence, then the fiction and the sources.
const CONTENTS=[
  {group:"The answer",items:[{href:"#pick-a-year",label:"Pick a year"},{href:"#every-forecast",label:"Every forecast, by year"}]},
  {group:"The forecasts",items:FORECAST_THEMES.map((theme)=>({href:`#theme-${theme.key}`,label:theme.title,number:theme.number}))},
  {group:"The evidence",items:[{href:"#trends",label:"Where the curves point"},{href:"#others",label:"What others expect"},{href:"#radar",label:"On the radar"},{href:"#early-signs",label:"Early signs"},{href:"#timeline",label:"Timeline, 2022 to 2045"}]},
  {group:"Also here",items:[{href:"#scenarios",label:"Scenario records"},{href:"#signals",label:"Sources"}]},
] as {group:string;items:{href:string;label:string;number?:string}[]}[];
const HORIZON_NOTES:Record<number,string>={2030:"The near term",2035:"Ten years out",2045:"The long horizon"};
/** How many of three bars a forecast's present-day signals fill, and the short word beside them. */
const SIGNAL_BARS:Record<"low"|"medium"|"high",number>={low:1,medium:2,high:3};
const CONFIDENCE_SHORT:Record<"low"|"medium"|"high",string>={low:"Weak signals",medium:"Some signals",high:"Strong signals"};

const isTopic=(value:string|undefined):value is ForecastTopic=>FORECAST_TOPICS.includes(value as ForecastTopic);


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

  return <AppShell active="horizon">
    <JsonLd data={sectionGraph("/horizon-2045","WebPage")}/>
    <PageHero tone="amber" eyebrow="Forecast · 2022 → 2045" title="Forecast to 2045"
      lede={<p>How the web changes as agents start negotiating for people and proof outlives the servers it came from. Each forecast names its signals and what would prove it wrong. Predictions, not observations.</p>}
      stats={[{value:all.length,label:topic?`${TOPIC_LABELS[topic]} forecasts`:"Forecasts"},{value:chapterCount,label:"Chapters"},{value:SIGNALS.length,label:"Sourced signals"}]}
      actions={<nav aria-label="Filter forecasts by topic" className="flex flex-wrap gap-1.5">
        <Link scroll={false} transitionTypes={[SHUFFLE]} href="/horizon-2045" aria-current={!topic?"true":undefined} className={`pill pill-sm ${!topic?"pill-active":"text-muted"}`}>All topics</Link>
        {FORECAST_TOPICS.map((key)=><Link scroll={false} transitionTypes={[SHUFFLE]} key={key} href={`/horizon-2045?topic=${key}`} aria-current={topic===key?"true":undefined} className={`pill pill-sm ${topic===key?"pill-active":"text-muted"}`}>{TOPIC_LABELS[key]}</Link>)}
      </nav>}
      visual={<figure>
        <CountdownDial initialNowMs={nowMs} image={HERO_SCENE?{src:HERO_SCENE.src,alt:`AI-generated concept image: ${HERO_SCENE.caption}`}:undefined}/>
        <figcaption className="mono mt-3 text-center text-[11px] leading-5 text-inverse-muted">Counting down to 1 January 2045, 00:00 UTC, by your device&apos;s clock.{HERO_SCENE&&<> Behind it: {HERO_SCENE.title.toLowerCase()}, a concept image, AI-generated · <Link href="/gallery" className="underline hover:text-white">all 2045 scenes</Link></>}</figcaption>
      </figure>}/>

    {topic&&<section aria-labelledby="filtered" className="glow-panel glow-amber mt-2 rounded-[20px] px-6 py-6 md:px-10">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="filtered" className="text-xl tracking-[-.02em]">{TOPIC_LABELS[topic]}: {all.length} {all.length===1?"forecast":"forecasts"} in {chapterCount} {chapterCount===1?"chapter":"chapters"}</h2>
        <Link scroll={false} transitionTypes={[SHUFFLE]} href="/horizon-2045" className="pill pill-sm">Show all topics <span aria-hidden>×</span></Link>
      </div>
      <ol className="mt-4 grid gap-2 md:grid-cols-2">{all.map((forecast)=><li key={forecast.id}><a href={`#${forecast.id}`} className="flex gap-3 rounded-xl bg-white/[.06] p-3 ring-1 ring-white/10 hover:bg-white/[.1]">
        <span className="mono shrink-0 text-[12px] text-[#f2b33d]">{forecast.id}</span><span className="text-[14px] leading-snug">{forecast.claim}</span>
      </a></li>)}</ol>
    </section>}

    {!topic&&<nav aria-label="On this page" className="mt-2 card grid gap-6 px-6 py-6 text-sm sm:grid-cols-2 md:px-10 lg:grid-cols-[1fr_1.6fr_1fr_1fr]">
      {CONTENTS.map((part)=><div key={part.group}>
        <p className="eyebrow">{part.group}</p>
        <ul className="mt-1 sm:mt-2 sm:space-y-1.5">{part.items.map((item)=><li key={item.href}><a href={item.href} className="group flex items-baseline gap-2.5 text-muted hover:text-ink max-sm:py-1.5">{item.number&&<span className="mono text-[11px] text-dim">{item.number}</span>}<span className="group-hover:underline">{item.label}</span></a></li>)}</ul>
      </div>)}
    </nav>}

    {!topic&&<section className="pt-10" aria-labelledby="pick-a-year">
      <div className="mb-6"><h2 id="pick-a-year" className="h-section">Pick a year</h2><p className="mt-3 max-w-2xl leading-7 text-muted">Drag back to 2022, when ChatGPT took AI mainstream, to see what was measured and the verified incidents of each year; drag forward to see which forecasts should be true by then, where each sourced trend points, and what others expect. Anything after today is a projection.</p></div>
      <YearSlider views={yearViews(nowMs)} thisYear={Math.floor(now)}/>
    </section>}

    {!topic&&<section className="pt-10" aria-labelledby="every-forecast">
      <div className="mb-6"><h2 id="every-forecast" className="h-section">Every forecast, by year</h2><p className="mt-3 max-w-2xl leading-7 text-muted">{all.length} forecasts, grouped by the year each should be true. The colour is its chapter; the bars show how strong the present-day signals for it are. Open one to read the reasoning, the signals behind it and what would prove it wrong.</p></div>
      <div className="space-y-8">{FORECAST_HORIZONS.map((horizon)=>{
        const items=all.filter((forecast)=>forecast.horizon===horizon);
        return <div key={horizon}>
          <div className="mb-3 flex items-baseline gap-3 px-1">
            <p className="number text-[2rem] leading-none tracking-[-.04em]">By {horizon}</p>
            <p className="eyebrow">{HORIZON_NOTES[horizon]} · {items.length} forecasts</p>
          </div>
          <ol className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">{items.map((forecast)=><li key={forecast.id} className={`${chapterHue(forecast.theme)} flex`}>
            {(()=>{const picture=forecastArt(forecast.id);return <a href={`#${forecast.id}`} className="card group relative flex w-full flex-col overflow-hidden transition-shadow hover:shadow-[inset_0_0_0_1px_var(--hairline-strong)]">
              {picture?.image
                ?<span className="relative block aspect-[16/9] overflow-hidden bg-raised">
                  <Image src={picture.image.src} alt={`AI illustration: ${picture.alt}`} fill sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"/>
                  <span aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/45 to-transparent"/>
                  <span className="absolute bottom-2 right-2.5 rounded-full bg-black/45 px-2 py-0.5 text-[11px] tracking-[.04em] text-white/85 backdrop-blur-sm">AI illustration</span>
                  <span aria-hidden className="hue-dot absolute inset-x-0 bottom-0 h-1"/>
                </span>
                :<span aria-hidden className="hue-dot absolute inset-x-0 top-0 h-1"/>}
              <span className="flex flex-1 flex-col p-5">
              <span className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[.12em]" style={{color:"var(--hue-ink)"}}><span aria-hidden className="hue-dot h-2 w-2 rounded-full"/>{themeTitle(forecast.theme)}</span>
              <span className="mt-3 block text-[17px] leading-snug tracking-[-.01em] group-hover:underline">{forecast.claim}</span>
              <span className="mt-auto flex items-center justify-between gap-3 pt-5">
                <span className="mono text-[11px] text-muted">{forecast.id}</span>
                <span className="flex items-center gap-2 text-[11px] text-muted" title={CONFIDENCE[forecast.confidence]}>
                  <span aria-hidden className="flex items-end gap-[3px]">{[1,2,3].map((bar)=><span key={bar} className={`w-[5px] rounded-[2px] ${bar<=SIGNAL_BARS[forecast.confidence]?"hue-dot":"bg-[var(--hairline-strong)]"}`} style={{height:`${4+bar*3}px`}}/>)}</span>
                  {CONFIDENCE_SHORT[forecast.confidence]}
                </span>
              </span>
              </span>
            </a>;})()}
          </li>)}</ol>
        </div>;
      })}</div>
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
            <ul className="mt-5 flex flex-wrap gap-1.5">{items.map((forecast)=><li key={forecast.id}><a href={`#${forecast.id}`} className="pill pill-sm text-muted hover:text-ink"><span className="mono hue-text">{forecast.id}</span> by {forecast.horizon}</a></li>)}</ul>
          </div>
          {image&&<figure className="min-w-0">
            <div className="relative aspect-[16/10] overflow-hidden rounded-[14px] bg-raised"><Image src={image.src} alt={`AI-generated concept image: ${image.caption}`} fill sizes="(min-width: 1024px) 40vw, 92vw" className="object-cover"/></div>
            <figcaption className="mono mt-2 text-[11px] text-muted">{image.title} · concept image, AI-generated</figcaption>
          </figure>}
        </div>;})()}
        <div className="grid gap-2 lg:grid-cols-2">{items.map((forecast)=><CardMotion key={forecast.id} id={`forecast-${forecast.id}`}><ForecastCard forecast={forecast}/></CardMotion>)}</div>
      </section>;
    })}

    {!topic&&<section className="pt-16" aria-labelledby="trends">
      <div className="mb-6 grid gap-3 border-t hairline pt-8 md:grid-cols-[6rem_1fr]">
        <p className="mono text-[13px] text-muted">Evidence</p>
        <div><h2 id="trends" className="h-section">Where the curves point</h2><p className="mt-3 max-w-2xl leading-7 text-muted">Four sourced series, each fitted and extended to 2045. <span className="text-verified">Teal</span> is what was measured; <span className="text-scenario">amber</span> is where the fitted trend goes if nothing changes. Trends bend, so read the projections as a scale, not a schedule.</p></div>
      </div>
      <TrendSection series={TREND_SERIES} now={now} nowMs={nowMs}/>
    </section>}

    {!topic&&<section className="pt-16" aria-labelledby="others">
      <div className="mb-6 border-t hairline pt-8"><h2 id="others" className="h-section">What others expect</h2><p className="mt-3 max-w-2xl leading-7 text-muted">Dates other people have published, from the most hurried to the most patient: forecasts, goals organizations have set themselves, and trends their authors extended. They are not Frontier Drift&apos;s forecasts, they disagree with one another, and none of them has happened yet. Each links to its source.</p></div>
      <ol className="grid gap-2 lg:grid-cols-2">{outsideForecastsByYear().map((item)=>{const signal=signalFor(item.signal);return <li key={`${item.signal}-${item.by}-${item.what}`} className="card flex gap-5 p-5 md:p-6">
        <p className="number w-[4.2ch] shrink-0 text-[2rem] leading-none tracking-[-.04em]">{item.year}</p>
        <div className="min-w-0">
          <p className="mono text-[11px] text-muted">{OUTSIDE_KIND_LABELS[item.kind]} · {item.by}</p>
          <p className="mt-1.5 text-[17px] leading-snug tracking-[-.01em]">{item.what}</p>
          {item.terms&&<p className="mt-1.5 text-sm leading-6 text-muted">{item.terms}</p>}
          <p className="mt-2 text-sm text-muted">{item.who}{signal&&<>, <a href={`#signal-${signal.key}`} className="text-link">{signal.published}</a></>}</p>
        </div>
      </li>;})}</ol>
    </section>}

    {!topic&&(()=>{
      const summary=earlySignsSummary();
      const spreading=FORECASTS.flatMap((forecast)=>watchViews(forecast).filter((view)=>view.status==="spreading").map((view)=>({forecast,view})));
      return <section className="pt-16" aria-labelledby="early-signs">
        <div className="mb-6 border-t hairline pt-8"><h2 id="early-signs" className="h-section">Early signs</h2><p className="mt-3 max-w-2xl leading-7 text-muted">Each forecast names three things to watch for. We searched for dated, sourced sightings of each: {summary.seen} of {summary.watchItems} have at least one, from {summary.sightings} sightings, and {summary.spreading} are already spreading through a binding rule or adoption at scale. A sighting means a watch item has started, not that the forecast will come true. Open any forecast below to see its sightings and sources. Last searched {sightingDate(SIGHTINGS_CHECKED)}.</p></div>
        <ul className="grid gap-2 md:grid-cols-2">{spreading.map(({forecast,view})=><li key={`${forecast.id}-${view.item}`} className={`card hue-edge ${chapterHue(forecast.theme)} p-4 pl-5`}>
          <p className="mono text-[11px] text-muted"><span className="text-verified">Spreading</span> · <a href={`#${forecast.id}`} className="text-link">{forecast.id}</a></p>
          <p className="mt-1.5 leading-6">{view.item}</p>
          <p className="mt-1 text-[13px] leading-5 text-muted">{view.sightings.filter((sighting)=>sighting.stage==="spreading").map((sighting)=>`${sighting.who}, ${sightingDate(sighting.date)}`).join(" · ")}</p>
        </li>)}</ul>
      </section>;
    })()}
    {!topic&&<section className="pt-16" aria-labelledby="radar">
      <div className="mb-6 border-t hairline pt-8"><h2 id="radar" className="h-section">On the radar</h2><p className="mt-3 max-w-2xl leading-7 text-muted">Arguments that are not yet one of our forecasts but that more than one independent, credible voice is now making. They record what people argued, not what has happened, and each could change a forecast here.</p></div>
      <ul className="grid gap-2 lg:grid-cols-2">{RADAR.map((item)=><li key={item.key} id={`radar-${item.key}`} className={`card hue-edge ${chapterHue(item.theme)} flex scroll-mt-24 flex-col p-5 pl-6 md:p-7 md:pl-8`}>
        <p className="mono text-[11px] text-muted"><span className="hue-text">{themeTitle(item.theme)}</span> · {item.sources.length} sources</p>
        <h3 className="mt-2 text-xl leading-snug tracking-[-.02em]">{item.title}</h3>
        <p className="mt-2 leading-7 text-muted">{item.summary}</p>
        <p className="mt-3 text-sm leading-6"><span className="eyebrow mr-2">Why it matters</span><span className="text-muted">{item.bearing.split(/(FC-\d{4}-\d{2})/).map((part,i)=>/^FC-\d{4}-\d{2}$/.test(part)?<a key={i} href={`#${part}`} className="text-link">{part}</a>:part)}</span></p>
        <ul className="mt-4 space-y-1.5 border-t hairline pt-3 text-sm">{item.sources.map((source)=><li key={source.url}><a href={source.url} target="_blank" rel="noopener" className="text-link">{source.title}</a> <span className="text-muted">· {source.author}, {essayDate(source.published)}</span> <span className="mono text-[11px] text-muted/70" title={`SHA-256 ${source.content_hash}`}>retrieved {source.retrieved_at.slice(0,10)}</span></li>)}</ul>
      </li>)}</ul>
    </section>}

    <section className="pt-16" aria-labelledby="timeline">
      <div className="mb-6 border-t hairline pt-8"><h2 id="timeline" className="h-section">Timeline, 2022 to 2045</h2><p className="mt-3 max-w-2xl leading-7 text-muted">From ChatGPT&apos;s launch to 2045: the verified incidents since, every forecast on one line, the standards and launches already behind them, and the years the trends above cross notable marks.</p></div>
      <HorizonTimeline forecasts={all} now={now} crossings={topic?[]:timelineCrossings(nowMs)} incidents={topic?[]:incidentMarks(verified.map((r)=>r.record))}/>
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

    {!topic&&<section className="pt-16" aria-labelledby="scenarios">
      <div className="mb-6 border-t hairline pt-8"><h2 id="scenarios" className="h-section">Scenario records</h2><p className="mt-3 max-w-2xl leading-7 text-muted">Modeled 2045 incidents written in the same record format as real ones, so analysts can test what the taxonomy would need to capture. Nothing in them has happened.</p></div>
      <div className="grid gap-2 lg:grid-cols-2">{scenarios.map((item)=><RecordRow key={item.record.id} record={item.record}/>)}</div>
    </section>}
    {!topic&&<section className="pt-4" aria-label="A page in 2045">
      <Link href="/horizon-2045/pages" className="card group flex flex-wrap items-center justify-between gap-4 px-6 py-6 transition-colors hover:bg-raised md:px-12">
        <span><span className="eyebrow block">Concept renders · fictional</span><span className="mt-1 block text-xl tracking-[-.02em] md:text-2xl">A page in 2045</span><span className="mt-1 block text-sm text-muted">What an ordinary web page might look like if the forecasts hold.</span></span>
        <span aria-hidden className="text-2xl text-muted transition-transform group-hover:translate-x-1">→</span>
      </Link>
    </section>}

    <section className="pt-16" aria-labelledby="signals">
      <div className="mb-6 border-t hairline pt-8"><h2 id="signals" className="h-section">Sources</h2><p className="mt-3 max-w-2xl leading-7 text-muted">Every present-day signal the forecasts cite, grouped by how settled it is. Only W3C Recommendations and NIST standards count as established.</p></div>
      <div className="space-y-10">{signalsByMaturity().map((group)=><section key={group.maturity} aria-labelledby={`signals-${group.maturity}`}>
        <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h3 id={`signals-${group.maturity}`} className={`text-lg tracking-[-.01em] ${group.maturity==="established"||group.maturity==="law"?"text-verified":""}`}>{group.label}</h3>
          <span className="mono text-[11px] text-muted">{group.signals.length} {group.signals.length===1?"signal":"signals"}</span>
          <p className="basis-full max-w-2xl text-sm leading-6 text-muted">{group.note}</p>
        </div>
        <ul className="grid gap-2 lg:grid-cols-2">{group.signals.map((signal)=><li key={signal.key} id={`signal-${signal.key}`} className="card flex scroll-mt-24 flex-col p-5 target:outline-2 target:outline-offset-2 target:outline-[var(--ink)]/50 md:p-6">
          <p className="text-[13px] text-muted">{signal.publisher} · {signal.published}</p>
          <a href={signal.uri} target="_blank" rel="noreferrer" className="mt-1 text-[17px] leading-snug tracking-[-.01em] hover:underline">{signal.title}</a>
          <p className="mt-2 max-w-prose text-[15px] leading-7 text-muted">{signal.shows}</p>
          <p className="mono mt-auto pt-4 text-[11px] text-muted/70" title={`SHA-256 ${signal.content_hash}`}>Retrieved {signal.retrieved_at.slice(0,10)} · sha256 {signal.content_hash.slice(0,10)}…</p>
        </li>)}</ul>
      </section>)}</div>
    </section>
  </AppShell>;
}
