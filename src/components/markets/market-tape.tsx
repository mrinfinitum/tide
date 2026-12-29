import type {MetricDatum} from "@/lib/types/domain";
import {MoveLegend,MoveTrend,moveText} from "@/components/markets/move";

// The Markets header's instrument: the ten cross-asset series behind the two scores, each with its latest official
// reading, its three-month change and which way it is moving. Every value, change and trend is computed in lib
// (loadMarketPageData), and so is each move's colour level (lib/markets/move-level.ts); this only lays them out.
// Stale series are marked in rust.
const fmtDay=(date:string)=>new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});

export function MarketTape({metrics}:{metrics:readonly MetricDatum[]}){
  if(metrics.length===0)return <div className="hero-inset"><p className="text-[15px] leading-7 text-inverse-muted">No market series has a stored reading yet. They arrive with the daily FRED fetch.</p></div>;
  const dates=metrics.map((metric)=>metric.observedAt).filter((date):date is string=>Boolean(date)).sort();
  return <figure className="w-full">
    <table className="w-full border-collapse text-[14px]">
      <caption className="sr-only">Market series behind the scores: latest reading, three-month change and trend</caption>
      <thead><tr className="border-b border-white/[.12] text-[10.5px] font-medium uppercase tracking-[.12em] text-inverse-muted">
        <th scope="col" className="pb-2.5 text-left font-medium">Series</th>
        <th scope="col" className="pb-2.5 pr-4 text-right font-medium">Latest</th>
        <th scope="col" className="pb-2.5 pr-4 text-right font-medium">3 mo</th>
        <th scope="col" className="hidden pb-2.5 text-left font-medium sm:table-cell">Trend</th>
      </tr></thead>
      <tbody>{metrics.map((metric)=><tr key={metric.id} className="border-b border-white/[.07] last:border-b-0">
        <th scope="row" className="py-2 pr-3 text-left font-normal text-inverse-text">{metric.label}{metric.freshness==="stale"&&<span className="ml-1.5 text-[11px] font-medium uppercase tracking-[.08em] !text-[#ff8a9a]">stale</span>}</th>
        <td className="number py-2 pr-4 text-right text-[15px] text-inverse-text">{metric.value}</td>
        <td className={`mono py-2 pr-4 text-right text-[12px] whitespace-nowrap ${moveText(metric,"text-inverse-muted")}`}>{metric.change?.replace(/\s*3M$/,"")??"—"}</td>
        <td className="hidden py-2 text-[12.5px] sm:table-cell"><MoveTrend metric={metric} fallback="text-inverse-muted"/></td>
      </tr>)}</tbody>
    </table>
    <figcaption className="mt-4 text-[12.5px] leading-5 text-inverse-muted">
      <MoveLegend className="mb-2 text-inverse-text"/>
      The series behind both scores, from FRED. Readings dated {fmtDay(dates[0])} to {fmtDay(dates[dates.length-1])}; monthly series such as copper lag the daily ones. Colour compares each 3-month move with the series&apos; own 3-month moves since 2024.
    </figcaption>
  </figure>;
}
