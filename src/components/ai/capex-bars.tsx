import {CompanyMark} from "@/components/brand/company-mark";
import type {CapexByCompany} from "@/lib/data/dashboard/capex-metrics";

// The AI capital header's instrument: what each of the largest AI builders spent on property and equipment over its
// latest four reported quarters, from SEC filings. The sums are computed in lib (capexByCompany); bars share one scale.
const fmtBillions=(dollars:number)=>`$${(dollars/1e9).toFixed(0)}B`;
const fmtQuarter=(date:string)=>new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US",{month:"short",year:"numeric",timeZone:"UTC"});

export function CapexBars({rows}:{rows:readonly CapexByCompany[]}){
  if(rows.length===0)return <div className="hero-inset"><p className="text-[15px] leading-7 text-inverse-muted">No filings are stored yet. Capital spending arrives with the daily fetch from SEC EDGAR.</p></div>;
  const largest=rows[0].ttm;
  const quarters=rows.map((row)=>row.quarterEnded).sort();
  return <figure className="w-full">
    <p className="text-[10.5px] font-medium uppercase tracking-[.14em] text-inverse-muted">Spent on servers, chips and buildings · last 12 months</p>
    <ul className="mt-5 space-y-4">{rows.map((row)=><li key={row.ticker} className="grid grid-cols-[7.5rem_minmax(0,1fr)] items-center gap-4">
      <span className="flex min-w-0 items-center gap-2.5 text-[14px] text-inverse-text"><CompanyMark name={row.name}/><span className="truncate">{row.name}</span></span>
      <span className="flex items-center gap-3">
        <span aria-hidden className="h-3 rounded-r-[4px]" style={{width:`${Math.max(4,(row.ttm/largest)*100)*0.78}%`,background:"var(--hue-1)"}}/>
        <span className="number shrink-0 text-[17px] text-inverse-text">{fmtBillions(row.ttm)}</span>
        {row.stale&&<span className="text-[11px] font-medium uppercase tracking-[.08em] !text-[#ff8a9a]">stale</span>}
      </span>
    </li>)}</ul>
    <figcaption className="mt-5 text-[12.5px] leading-5 text-inverse-muted">Cash paid for property and equipment in each company&apos;s latest four reported quarters, ending {fmtQuarter(quarters[0])} to {fmtQuarter(quarters[quarters.length-1])}, as filed with the SEC. All capital spending, not only AI; fiscal years differ.</figcaption>
  </figure>;
}
