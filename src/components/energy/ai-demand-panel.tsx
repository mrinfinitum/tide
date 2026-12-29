import {Sparkline} from "@/components/indicators/sparkline";
import type {MetricDatum} from "@/lib/types/domain";

// AI demand on the Energy page: the money and industry pulling on the grid. Every figure, change and line is
// computed in lib (loadEnergyHub); this only lays them out. Color marks which card is which, never a value's meaning:
// each card also says in words whether it is rising or falling.
const TILE_HUES=["hue-2","hue-3","hue-4","hue-5","hue-6"] as const;
const LEAD_WASH={backgroundImage:"radial-gradient(120% 90% at 0% 0%, color-mix(in srgb, var(--hue-1) 30%, transparent), transparent 62%), radial-gradient(90% 80% at 100% 100%, color-mix(in srgb, var(--hue-3) 24%, transparent), transparent 66%), var(--grain)"};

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
  return <div className="grid gap-2 lg:grid-cols-[1.2fr_1fr]">
    <article className="card hue-1 flex flex-col p-6 md:p-9" style={LEAD_WASH}>
      <p className="eyebrow hue-text">The money pulling on the grid</p>
      <h3 className="mt-3 text-[clamp(1.35rem,2.1vw,1.8rem)] leading-tight tracking-[-.02em]">{lead.label}</h3>
      <p className="number hue-text mt-6 text-[clamp(3.2rem,7vw,5.5rem)] leading-none tracking-[-.04em]">{lead.value}</p>
      {lead.spark&&<Sparkline spark={lead.spark} stroke="var(--hue-1)" height={64} className="mt-6 !h-16"/>}
      <div className="mt-5"><Status metric={lead}/></div>
      {lead.context&&<p className="mt-3 max-w-xl text-[15px] leading-7 text-muted">{lead.context}</p>}
      <div className="mt-auto border-t border-[var(--hairline)] pt-4"><Source metric={lead}/></div>
    </article>
    <div className="grid gap-2">{rest.map((metric,index)=><article key={metric.id} className={`card ${TILE_HUES[index%TILE_HUES.length]} hue-wash hue-edge flex flex-col p-5 md:p-6`}>
      <h3 className="t-title flex items-center gap-2.5"><span aria-hidden className="hue-dot h-2 w-2 shrink-0 rounded-full"/>{metric.label}</h3>
      <div className="mt-3 flex items-end justify-between gap-5">
        <p className="number hue-text text-[2.3rem] leading-none tracking-[-.03em]">{metric.value}</p>
        {metric.spark&&<Sparkline spark={metric.spark} stroke="var(--hue)" width={120} className="!w-32 shrink-0"/>}
      </div>
      <div className="mt-3"><Status metric={metric}/></div>
      {metric.context&&<p className="mt-2 line-clamp-2 text-sm leading-6 text-muted">{metric.context}</p>}
      <div className="mt-auto pt-3"><Source metric={metric}/></div>
    </article>)}</div>
  </div>;
}
