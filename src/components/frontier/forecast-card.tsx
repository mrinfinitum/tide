import Link from "next/link";
import {FORECAST_THEMES,chapterHue,signalFor,type Forecast} from "@/lib/frontier/forecasts";
import {getRecord} from "@/lib/frontier/records";
import {sightingDate,watchViews,type WatchStatus} from "@/lib/frontier/early-signs";
import {StatusBadge} from "./status-badge";

export const CONFIDENCE:Record<Forecast["confidence"],string>={high:"Strong present-day signals",medium:"Some present-day signals",low:"Weak present-day signals"};

const WATCH_STATUS:Record<WatchStatus,{label:string;className:string}>={
  spreading:{label:"Spreading",className:"text-verified"},
  "first-signs":{label:"First signs",className:"text-scenario"},
  none:{label:"Not seen yet",className:"text-dim"},
};

export function ForecastCard({forecast}:{forecast:Forecast}){
  const chapter=FORECAST_THEMES.find((theme)=>theme.key===forecast.theme);
  const watch=watchViews(forecast);
  const seen=watch.filter((view)=>view.status!=="none").length;
  return <article id={forecast.id} className={`@container card hue-edge ${chapterHue(forecast.theme)} flex scroll-mt-24 gap-4 p-5 pl-6 md:p-7 md:pl-8`}>
    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="mono text-[12px] hue-text">{chapter?.number} · {forecast.id}</span>
        <StatusBadge status="forecast"/>
        <span className="mono text-[11px] text-muted">by {forecast.horizon} · {CONFIDENCE[forecast.confidence]}</span>
      </div>
      <h3 className="mt-3 text-xl leading-snug tracking-[-.02em] md:text-2xl">{forecast.claim}</h3>
      <p className="mt-3 max-w-3xl leading-7 text-muted">{forecast.story}</p>
      <p className="mt-4 text-sm leading-6"><span className="eyebrow mr-2">Wrong if</span><span className="text-muted">{forecast.wrongIf}</span></p>
      <details className="group mt-5 border-t hairline pt-4">
        <summary className="flex cursor-pointer list-none items-center gap-2 text-sm text-muted hover:text-ink [&::-webkit-details-marker]:hidden"><span aria-hidden className="inline-block transition-transform group-open:rotate-90">›</span>What it rests on and what to watch <span className="mono text-[11px] text-dim">{forecast.signals.length} {forecast.signals.length===1?"signal":"signals"} · {seen} of {watch.length} early signs seen</span></summary>
        <div className="mt-4 grid gap-5 text-sm @2xl:grid-cols-2">
          <div>
            <p className="eyebrow">Built on</p>
            {forecast.signals.length?<ul className="mt-2 space-y-1.5">{forecast.signals.map((ref)=>{
              const signal=signalFor(ref);
              if(signal)return <li key={ref}><a href={`#signal-${signal.key}`} className="text-link">{signal.title}</a> <span className="mono text-[11px] text-muted">{signal.publisher}, {signal.published}</span></li>;
              const record=getRecord(ref)?.record;
              return record?<li key={ref}><Link href={`/records/${ref}`} className="text-link">{ref}</Link> <span className="text-muted">{record.title}</span></li>:null;
            })}</ul>:<p className="mt-2 text-muted">No direct signal yet; this is extrapolation.</p>}
          </div>
          <div>
            <p className="eyebrow">Watch for</p>
            <ul className="mt-2 space-y-3">{watch.map((view)=><li key={view.item}>
              <p className="text-muted"><span className={`mono mr-2 text-[10.5px] uppercase tracking-wide ${WATCH_STATUS[view.status].className}`}>{WATCH_STATUS[view.status].label}</span>{view.item}</p>
              {view.sightings.length>0&&<ul className="mt-1.5 space-y-1.5 border-l hairline pl-3 text-[13px] leading-5">{view.sightings.map((sighting)=><li key={sighting.what}>
                <span className="mono text-[11px] text-dim">{sightingDate(sighting.date)}</span> {sighting.what}{sighting.note&&<span className="text-muted"> {sighting.note}</span>}{" "}
                {sighting.sources.map((source,i)=><span key={source.url}>{i>0&&", "}<a href={source.url} target="_blank" rel="noopener" className="text-link" title={`Retrieved ${source.retrieved_at.slice(0,10)} · SHA-256 ${source.content_hash}`}>{source.publication}</a></span>)}
              </li>)}</ul>}
            </li>)}</ul>
          </div>
        </div>
      </details>
    </div>
  </article>;
}
