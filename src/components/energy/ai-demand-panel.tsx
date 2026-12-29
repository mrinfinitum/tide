import {Sparkline} from "@/components/indicators/sparkline";
import type {MetricDatum} from "@/lib/types/domain";

// AI demand on the Energy page: the money and industry pulling on the grid. Every figure, change and line is
// computed in lib (loadEnergyHub); this only lays them out. One accent (the page's blue) marks the lead figure and
// the trend lines; each card says in words whether it is rising or falling.
const LEAD_WASH={backgroundImage:"radial-gradient(90% 80% at 0% 0%, color-mix(in srgb, var(--hue-1) 12%, transparent), transparent 70%), var(--grain)"};

function Source({metric}:{metric:MetricDatum}){
  return metric.source
    ?<p className="t-source">{metric.source} · {metric.observedAt}</p>
    :<p className="t-source !text-rust" title="No stored observation with a source and date backs this value">No live source · not verified</p>;
}

function Status({metric}:{metric:MetricDatum}){
  return <p className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
    <span className={`t-status ${metric.tone}`}>{metric.trend}</span>
    {metric.change&&<span className="font-mono text-[12.5px] text-muted">{metric.change}</span>}
    {metric.freshness&&metric.freshness!=="fresh"&&<span className={`t-status ${metric.freshness==="stale"?"text-rust":"text-muted"}`}>{metric.freshness}</span>}
  </p>;
}

export function AiDemandPanel({metrics}:{metrics:readonly MetricDatum[]}){
  if(metrics.length===0)return <p className="card p-6 text-muted">No AI demand series has a stored reading right now, so nothing is shown in its place.</p>;
  const [lead,...rest]=metrics;
  // The lead figure across the full width (figure on the left, what it is and its source on the right), then the
  // smaller series in one row beneath it.
  return <div className="grid gap-2">
    <article className="card grid gap-8 p-6 md:p-9 lg:grid-cols-2 lg:items-end" style={LEAD_WASH}>
      <div>
        <p className="eyebrow">The money pulling on the grid</p>
        <h3 className="mt-3 text-[clamp(1.35rem,2.1vw,1.8rem)] leading-tight tracking-[-.02em]">{lead.label}</h3>
        <p className="number mt-6 text-[clamp(3.2rem,7vw,5.5rem)] leading-none tracking-[-.04em]">{lead.value}</p>
        {lead.spark&&<Sparkline spark={lead.spark} stroke="var(--hue-1)" height={64} className="mt-6 !h-16"/>}
        <div className="mt-5"><Status metric={lead}/></div>
      </div>
      <div>
        {lead.context&&<p className="max-w-xl text-[15px] leading-7 text-muted">{lead.context}</p>}
        <div className="mt-4 border-t border-[var(--hairline)] pt-4"><Source metric={lead}/></div>
      </div>
    </article>
    <div className="grid gap-2 md:grid-cols-3">{rest.map((metric)=><article key={metric.id} className="card flex flex-col p-5 md:p-6">
      <h3 className="t-title">{metric.label}</h3>
      <div className="mt-3 flex items-end justify-between gap-5">
        <p className="number text-[2.3rem] leading-none tracking-[-.03em]">{metric.value}</p>
        {metric.spark&&<Sparkline spark={metric.spark} stroke="var(--hue-1)" width={120} className="!w-28 shrink-0"/>}
      </div>
      <div className="mt-3"><Status metric={metric}/></div>
      {metric.context&&<p className="mt-2 line-clamp-3 text-sm leading-6 text-muted">{metric.context}</p>}
      <div className="mt-auto pt-4"><div className="border-t border-[var(--hairline)] pt-3"><Source metric={metric}/></div></div>
    </article>)}</div>
  </div>;
}
