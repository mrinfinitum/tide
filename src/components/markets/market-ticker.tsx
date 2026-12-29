import type {MetricDatum} from "@/lib/types/domain";
import {ARROW,moveText} from "@/components/markets/move";

// A ticker of the latest official reading of each Markets series, drifting left (still for readers who prefer less
// motion, and paused on hover or focus). These are FRED's daily and monthly readings, each with its date: not live
// quotes. Every value, change and colour level comes from lib (loadMarketPageData).
const shortDay=(date:string)=>new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US",{month:"short",day:"numeric",timeZone:"UTC"});

function Items({metrics,copy=false}:{metrics:readonly MetricDatum[];copy?:boolean}){
  return <ul aria-hidden={copy||undefined} className={`flex shrink-0 ${copy?"ticker-copy":""}`}>{metrics.map((metric)=><li key={metric.id} className="flex items-baseline gap-2.5 border-l hairline px-5 whitespace-nowrap">
    <span className="text-[13px] text-muted">{metric.label}</span>
    <span className="number text-[15px] text-ink">{metric.value}</span>
    <span className={`mono text-[12px] ${moveText(metric)}`}><span aria-hidden>{ARROW[metric.direction]} </span>{metric.change?.replace(/\s*3M$/,"")??"—"}</span>
    {metric.observedAt&&<time dateTime={metric.observedAt} className="mono text-[10.5px] text-muted">{shortDay(metric.observedAt)}</time>}
  </li>)}</ul>;
}

export function MarketTicker({metrics}:{metrics:readonly MetricDatum[]}){
  if(metrics.length===0)return null;
  return <section aria-label="Latest official market readings" className="ticker card mt-2 flex flex-col overflow-hidden sm:flex-row sm:items-center">
    <div className="shrink-0 border-b hairline px-5 py-3 sm:border-r sm:border-b-0">
      <p className="eyebrow kicker [--kicker:var(--mv-favourable)]">Latest readings</p>
      <p className="mono mt-1 text-[10.5px] tracking-[.04em] text-muted">FRED · 3-mo change · not live quotes</p>
    </div>
    <div className="min-w-0 flex-1 overflow-hidden py-3.5 [mask-image:linear-gradient(90deg,transparent,#000_3%,#000_97%,transparent)]">
      <div className="ticker-track flex w-max"><Items metrics={metrics}/><Items metrics={metrics} copy/></div>
    </div>
  </section>;
}
