import Link from "next/link";
import {FORECAST_THEMES,chapterHue,signalFor,type Forecast} from "@/lib/frontier/forecasts";
import {getRecord} from "@/lib/frontier/records";
import {StatusBadge} from "./status-badge";

export const CONFIDENCE:Record<Forecast["confidence"],string>={high:"Strong present-day signals",medium:"Some present-day signals",low:"Weak present-day signals"};

export function ForecastCard({forecast}:{forecast:Forecast}){
  const chapter=FORECAST_THEMES.find((theme)=>theme.key===forecast.theme);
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
        <summary className="flex cursor-pointer list-none items-center gap-2 text-sm text-muted hover:text-ink [&::-webkit-details-marker]:hidden"><span aria-hidden className="inline-block transition-transform group-open:rotate-90">›</span>What it rests on and what to watch <span className="mono text-[11px] text-dim">{forecast.signals.length} {forecast.signals.length===1?"signal":"signals"}</span></summary>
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
            <ul className="mt-2 list-disc space-y-1.5 pl-4 text-muted marker:text-[var(--line)]">{forecast.watch.map((item)=><li key={item}>{item}</li>)}</ul>
          </div>
        </div>
      </details>
    </div>
  </article>;
}
