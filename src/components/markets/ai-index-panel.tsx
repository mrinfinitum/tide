import type {AiIndexView,IndexChange} from "@/lib/markets/ai-index-view";
import {IndexComparisonChart} from "./index-comparison-chart";

const formatDate=(date:string)=>new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"});
const formatValue=(value:number)=>value.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
const signed=(value:number,suffix:string)=>`${value>0?"+":value<0?"−":""}${Math.abs(value).toFixed(2)}${suffix}`;
const toneClass=(value:number|null)=>value===null?"text-muted":value>0?"text-sea":value<0?"text-rust":"text-muted";

function Change({change}:{change:IndexChange}){
  return <div><dt className="eyebrow">{change.window}</dt><dd className={`number mt-1 text-lg ${toneClass(change.percent)}`}>{change.percent===null?"—":signed(change.percent,"%")}</dd></div>;
}

export function AiIndexPanel({view,error}:{view:AiIndexView;error:string|null}){
  const anyLive=view.indexes.some((index)=>index.status==="live");
  if(!anyLive)return <div className="card px-6 py-10"><p className="text-lg">Index data unavailable</p><p className="mt-2 max-w-2xl text-sm leading-6 text-muted">No stored FRED closes were found for these indexes{error?` (${error})`:""}. TIDE does not draw a synthetic series; run the daily FRED ingestion to fill this section.</p></div>;
  return <div className="grid gap-2">
    <div className="grid gap-2 md:grid-cols-3">
      {view.indexes.map((index)=><article key={index.symbol} className="card flex flex-col p-6">
        <div className="flex items-start justify-between gap-3"><h3 className="text-lg font-medium tracking-[-.02em]">{index.label}</h3>{index.stale&&<span className="tag !bg-[var(--rust)] !text-white">Stale</span>}</div>
        <p className="mt-1 text-sm leading-6 text-muted">{index.note}</p>
        {index.latest?<>
          <p className="number mt-6 text-4xl">{formatValue(index.latest.value)}</p>
          <p className="eyebrow mt-2">Close · {formatDate(index.latest.observationDate)}</p>
          <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-3 border-t hairline pt-4">{index.changes.map((change)=><Change key={change.window} change={change}/>)}</dl>
        </>:<p className="mt-6 text-sm text-muted">No stored closes yet. Shown as unavailable rather than estimated.</p>}
        <p className="t-source mt-auto pt-6">FRED · {index.symbol}</p>
      </article>)}
    </div>
    <div className="card grid gap-8 p-6 md:p-8 lg:grid-cols-[1fr_.42fr]">
      {view.chart.baseDate?<IndexComparisonChart nasdaq100={view.chart.nasdaq100} sp500={view.chart.sp500} baseDate={view.chart.baseDate}/>:<p className="text-sm text-muted">The comparison chart needs overlapping Nasdaq-100 and S&amp;P 500 history.</p>}
      <div>
        <h3 className="text-lg font-medium tracking-[-.02em]">Tech versus the broad market</h3>
        <p className="mt-1 text-sm leading-6 text-muted">Nasdaq-100 change minus S&amp;P 500 change. Positive means the AI-heavy index is leading.</p>
        <dl className="mt-5 grid gap-2">{view.relative.map((item)=><div key={item.window} className="flex items-baseline justify-between border-t hairline pt-3"><dt className="eyebrow">{item.window}</dt><dd className={`number text-2xl ${toneClass(item.spreadPoints)}`}>{item.spreadPoints===null?"—":signed(item.spreadPoints," pts")}</dd></div>)}</dl>
      </div>
    </div>
  </div>;
}
