import type {Metadata} from "next";
import Link from "next/link";
import {ForecastCard} from "@/components/frontier/forecast-card";
import {RecordRow} from "@/components/frontier/record-row";
import {AppShell} from "@/components/layout/app-shell";
import {FORECAST_HORIZONS,FORECAST_THEMES,FORECAST_TOPICS,MATURITY_LABELS,SIGNALS,SIGNAL_MATURITY,TOPIC_LABELS,forecastsFor,type ForecastTopic} from "@/lib/frontier/forecasts";
import {filterRecords,latestRecords} from "@/lib/frontier/records";

export const metadata:Metadata={
  title:"Forecast to 2045",
  description:"How the web changes from 2026 to 2045: delegation to agents, portable identity and proof, metered machine traffic, and what breaks first. Every forecast names its present-day signals and what would prove it wrong.",
  alternates:{canonical:"/horizon-2045"},
};

const isTopic=(value:string|undefined):value is ForecastTopic=>FORECAST_TOPICS.includes(value as ForecastTopic);

export default async function HorizonPage({searchParams}:{searchParams:Promise<{topic?:string|string[]}>}){
  const raw=(await searchParams).topic;
  const topic=isTopic(Array.isArray(raw)?raw[0]:raw)?(Array.isArray(raw)?raw[0]:raw) as ForecastTopic:undefined;
  const all=forecastsFor({topic});
  const verified=filterRecords(latestRecords(),{status:"verified"});
  const scenarios=filterRecords(latestRecords(),{era:"era:2045-horizon"});
  const themeTitle=(key:string)=>FORECAST_THEMES.find((theme)=>theme.key===key)?.title??key;

  return <AppShell active="horizon">
    <header className="border-b hairline px-1 pt-10 pb-12 md:pt-20 md:pb-16">
      <p className="eyebrow">Forecast · 2026 → 2045</p>
      <h1 className="display mt-5 max-w-5xl text-[clamp(2.3rem,5.4vw,4.8rem)]">
        <span className="dim">The web stops being a place people visit</span> and becomes a place agents negotiate<span className="dim">, with proof that outlives the servers it came from.</span>
      </h1>
      <p className="mt-7 max-w-2xl text-lg leading-8 text-muted">{all.length} forecasts in four chapters. Each names the present-day signals it builds on, what to watch, and <span className="text-ink">what would prove it wrong</span>. These are predictions, not observations.</p>
      <nav aria-label="Filter forecasts by topic" className="mt-8 flex flex-wrap gap-1.5">
        <Link href="/horizon-2045" aria-current={!topic?"true":undefined} className={`pill !py-1 !text-[12px] ${!topic?"pill-active":"text-muted"}`}>All topics</Link>
        {FORECAST_TOPICS.map((key)=><Link key={key} href={`/horizon-2045?topic=${key}`} aria-current={topic===key?"true":undefined} className={`pill !py-1 !text-[12px] ${topic===key?"pill-active":"text-muted"}`}>{TOPIC_LABELS[key]}</Link>)}
      </nav>
    </header>

    <section className="pt-10" aria-labelledby="timeline">
      <h2 id="timeline" className="eyebrow mb-4">Timeline</h2>
      <div className="grid gap-2 md:grid-cols-4" aria-hidden="true">
        <div className="card p-5">
          <p className="mono text-[13px]">2026 <span className="text-muted">· baseline</span></p>
          <p className="mt-3 text-sm leading-6 text-muted"><span className="text-verified">{verified.length} verified records</span> and {SIGNALS.length} signals: protocols, laws and standards already shipping.</p>
        </div>
        {FORECAST_HORIZONS.map((horizon)=>{
          const items=all.filter((forecast)=>forecast.horizon===horizon);
          return <div key={horizon} className="card p-5">
            <p className="mono text-[13px]">{horizon} <span className="text-muted">· {items.length} forecast{items.length===1?"":"s"}</span></p>
            <ul className="mt-3 space-y-2.5">{items.map((forecast)=><li key={forecast.id} className="flex gap-2.5 text-sm leading-5"><span className="marker marker-scenario !min-h-0"/><a href={`#${forecast.id}`} tabIndex={-1} className="hover:underline">{forecast.claim}</a></li>)}</ul>
          </div>;
        })}
      </div>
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

    {FORECAST_THEMES.map((theme)=>{
      const items=all.filter((forecast)=>forecast.theme===theme.key);
      if(!items.length)return null;
      return <section key={theme.key} className="pt-16" aria-labelledby={`theme-${theme.key}`}>
        <div className="mb-6 grid gap-3 border-t hairline pt-8 md:grid-cols-[6rem_1fr]">
          <p className="mono text-[13px] text-muted">{theme.number}</p>
          <div><h2 id={`theme-${theme.key}`} className="display text-[clamp(1.7rem,3vw,2.6rem)]">{theme.title}</h2><p className="mt-3 max-w-2xl leading-7 text-muted">{theme.summary}</p></div>
        </div>
        <div className="grid gap-2">{items.map((forecast)=><ForecastCard key={forecast.id} forecast={forecast}/>)}</div>
      </section>;
    })}

    {!topic&&<section className="pt-16" aria-labelledby="scenarios">
      <div className="mb-6 border-t hairline pt-8"><h2 id="scenarios" className="display text-[clamp(1.7rem,3vw,2.6rem)]">Scenario records</h2><p className="mt-3 max-w-2xl leading-7 text-muted">Modelled 2045 incidents written in the same record format as real ones, so analysts can test what the taxonomy would need to capture. Nothing in them has happened.</p></div>
      <div className="grid gap-2">{scenarios.map((item)=><RecordRow key={item.record.id} record={item.record}/>)}</div>
    </section>}

    <section className="pt-16" aria-labelledby="signals">
      <div className="mb-6 border-t hairline pt-8"><h2 id="signals" className="display text-[clamp(1.7rem,3vw,2.6rem)]">Signals</h2><p className="mt-3 max-w-2xl leading-7 text-muted">The present-day evidence behind the forecasts, each labelled by how settled it is. Only W3C Recommendations and NIST standards count as established.</p></div>
      <div className="card divide-y divide-[var(--line)]">{SIGNALS.map((signal)=><div key={signal.key} id={`signal-${signal.key}`} className="grid scroll-mt-24 gap-2 p-5 md:grid-cols-[1fr_15rem] md:gap-8">
        <div className="min-w-0"><a href={signal.uri} target="_blank" rel="noreferrer" className="leading-snug hover:underline">{signal.title} ↗</a><p className="mt-1 text-sm leading-6 text-muted">{signal.shows}</p></div>
        <div className="mono text-[11px] leading-5 text-muted md:text-right">
          <p className={SIGNAL_MATURITY[signal.key]==="established"||SIGNAL_MATURITY[signal.key]==="law"?"text-verified":""}>{MATURITY_LABELS[SIGNAL_MATURITY[signal.key]??"research"]}</p>
          <p>{signal.publisher} · {signal.published}</p>
          <p title={signal.content_hash}>retrieved {signal.retrieved_at.slice(0,10)} · sha256 {signal.content_hash.slice(0,10)}…</p>
        </div>
      </div>)}</div>
    </section>
  </AppShell>;
}
