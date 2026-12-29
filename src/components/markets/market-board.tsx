import type {MetricDatum} from "@/lib/types/domain";
import {MARKET_GROUPS} from "@/lib/markets/groups";
import {Sparkline} from "@/components/indicators/sparkline";
import {MOVE_STROKE,MoveLegend,MoveTrend,moveText} from "@/components/markets/move";

// The Markets series grouped by what they measure, each with its latest reading, a twelve-month line, its 3-month
// change and trend in its move colour, and its source and date. Every figure, line and level is computed in lib.
function Row({metric}:{metric:MetricDatum}){
  return <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-3 border-t hairline py-4 first:border-t-0 sm:grid-cols-[minmax(0,1fr)_7.5rem_auto]">
    <div className="min-w-0">
      <p className="text-[15px] font-medium">{metric.label}{metric.freshness==="stale"&&<span className="ml-2 text-[11px] font-medium tracking-[.08em] text-rust uppercase">stale</span>}</p>
      <p className="t-source mt-1">{metric.source} · {metric.observedAt}</p>
    </div>
    <div className="col-span-2 row-start-2 w-[7.5rem] sm:col-span-1 sm:row-start-auto">{metric.spark&&<Sparkline spark={metric.spark} stroke={metric.move?MOVE_STROKE[metric.move.level]:undefined} width={120} height={36}/>}</div>
    <div className="text-right">
      <p className="number text-[1.55rem] leading-none tracking-[-.02em]">{metric.value}</p>
      <p className="mt-1.5 flex justify-end gap-2 text-[12.5px]"><span className={`mono ${moveText(metric)}`}>{metric.change?.replace(/\s*3M$/,"")??"—"}</span><MoveTrend metric={metric}/></p>
    </div>
  </li>;
}

export function MarketBoard({metrics}:{metrics:readonly MetricDatum[]}){
  const byId=new Map(metrics.map((metric)=>[metric.id,metric]));
  const grouped=new Set(MARKET_GROUPS.flatMap((group)=>group.ids));
  const groups=[...MARKET_GROUPS.map((group)=>({...group,rows:group.ids.flatMap((id)=>byId.get(id)??[])})),
    {key:"other",title:"Other series",note:"",rows:metrics.filter((metric)=>!grouped.has(metric.id))}].filter((group)=>group.rows.length>0);
  return <div>
    <div className="grid gap-2 lg:grid-cols-2">{groups.map((group)=><article key={group.key} className="card p-6 md:p-7">
      <header className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1"><h3 className="display text-[1.6rem] leading-tight">{group.title}</h3>{group.note&&<p className="text-[13px] text-muted">{group.note}</p>}</header>
      <ul>{group.rows.map((metric)=><Row key={metric.id} metric={metric}/>)}</ul>
    </article>)}</div>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-1 text-[12.5px] text-muted">
      <MoveLegend/>
      <p className="max-w-2xl">Lines show the last 12 months. Changes are over 3 months. Colour compares each 3-month move with the series&apos; own 3-month moves since 2024: quiet if smaller than the middle one, sharp if larger than four in five.</p>
    </div>
  </div>;
}
