import type {EntityListing} from "@/lib/frontier/entity-markets";
import {filingUrl,financialRows,financialsStale,latestFiling,type CompanyFinancials,type FinancialRow,type PeriodValue,type Swing} from "@/lib/markets/sec-facts";

const date=(iso:string)=>new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});

function money(value:number,currency:string){
  const digits=Math.abs(value)>=1e9?1:0;
  return new Intl.NumberFormat("en-US",{style:"currency",currency,notation:"compact",minimumFractionDigits:digits,maximumFractionDigits:digits}).format(value).replace("-","−");
}

function change(pct:number|null,swing:Swing,positiveWord:string,negativeWord:string){
  if(swing==="to-positive")return `from a ${negativeWord}`;
  if(swing==="to-negative")return `from a ${positiveWord}`;
  if(pct===null)return null;
  const rounded=Math.round(pct);
  return `${rounded>0?"+":rounded<0?"−":""}${Math.abs(rounded)}%`;
}

/** A table cell: the figure, its change on a year earlier, and its own period if it differs from the column's. */
function Cell({value,currency,pct,swing,isIncome,columnEnd}:{value:PeriodValue|null;currency:string;pct:number|null;swing:Swing;isIncome:boolean;columnEnd:string|undefined}){
  if(!value)return <td className="py-3 pl-4 text-right text-muted">—</td>;
  const note=change(pct,swing,isIncome?"profit":"positive figure",isIncome?"loss":"negative figure");
  return <td className="py-3 pl-4 text-right align-top">
    <span className="number text-[17px]">{money(value.val,currency)}</span>{value.derived&&<sup className="text-muted" title="Derived: a year-to-date figure less the earlier part of the year">†</sup>}
    {note&&<span className="meta block">{note}</span>}
    {columnEnd&&value.end!==columnEnd&&<span className="meta block">to {date(value.end)}</span>}
  </td>;
}

function intro(entityName:string,link:EntityListing){
  const company=link.listing.company;
  if(link.relation==="leads")return <>{entityName} is {company}&rsquo;s {link.role}. These are {company}&rsquo;s figures.</>;
  if(link.relation==="parent")return <>{entityName} is made by {company}. These are {company}&rsquo;s figures for the whole company.</>;
  return null;
}

/** Headline figures from a listed company's own SEC filings: the latest quarter and full year, each against a year
 *  earlier, with the filing every figure came from. */
/** introAbove: the share price card above already says how the entity relates to the company. */
export function CompanyFinancials({company,link,entityName,retrievedAt,now,introAbove=false}:{company:CompanyFinancials;link:EntityListing;entityName:string;retrievedAt:string;now:Date;introAbove?:boolean}){
  const rows=financialRows(company);
  const latest=latestFiling(company);
  if(!rows.length||!latest)return null;
  const quarterEnd=rows[0].quarter?.end,yearEnd=rows[0].year?.end;
  const hasQuarter=rows.some((row)=>row.quarter),hasYear=rows.some((row)=>row.year);
  const anyDerived=rows.some((row)=>row.quarter?.derived||row.year?.derived);
  const newest=rows.flatMap((row)=>[row.quarter,row.year]).filter((v):v is PeriodValue=>v!==null).sort((a,b)=>b.filed.localeCompare(a.filed))[0];
  const stale=financialsStale(company,now);
  const isIncome=(row:FinancialRow)=>row.key==="operatingIncome"||row.key==="netIncome";
  return <section aria-labelledby="financials" className="card grid gap-8 p-6 md:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:gap-14">
    <div>
    <p className="eyebrow kicker">From its SEC filings</p>
    <h2 id="financials" className="h-section mt-3">{link.listing.company} in numbers <span className="text-muted">· {link.listing.ticker}</span></h2>
    {link.relation!=="self"&&!introAbove&&<p className="mt-3 max-w-md leading-7 text-muted">{intro(entityName,link)}</p>}
    <p className="meta mt-5">Changes are on the same period a year earlier.{anyDerived&&<> † Derived: a year-to-date figure less the earlier part of the year.</>}</p>
    {stale&&<p className="meta mt-2 text-ink"><span className="pill pill-sm">Stale</span> The newest figures here cover a period that ended {date(latest.periodEnd)}; a newer filing is due.</p>}
    <p className="meta mt-2">From {link.listing.company}&rsquo;s filings with the SEC (XBRL company facts), each figure as first filed · newest: <a className="text-link hover:text-ink" href={filingUrl(company.cik,newest.accn)} target="_blank" rel="noreferrer">{newest.form} filed {date(newest.filed)}</a> · checked {date(retrievedAt.slice(0,10))}</p>
    </div>
    <table className="w-full self-start text-[15px]">
      <thead><tr className="eyebrow text-left">
        <th scope="col" className="pb-2 font-normal"><span className="sr-only">Measure</span></th>
        {hasQuarter&&<th scope="col" className="pb-2 pl-4 text-right font-normal">Quarter{quarterEnd&&<span className="block normal-case tracking-normal">to {date(quarterEnd)}</span>}</th>}
        {hasYear&&<th scope="col" className="pb-2 pl-4 text-right font-normal">Full year{yearEnd&&<span className="block normal-case tracking-normal">to {date(yearEnd)}</span>}</th>}
      </tr></thead>
      <tbody className="divide-y divide-[var(--line)] border-t hairline">{rows.map((row)=><tr key={row.key}>
        <th scope="row" className="py-3 pr-2 text-left align-top font-normal text-muted">{row.label}</th>
        {hasQuarter&&<Cell value={row.quarter} currency={row.currency} pct={row.quarterChange} swing={row.quarterSwing} isIncome={isIncome(row)} columnEnd={quarterEnd}/>}
        {hasYear&&<Cell value={row.year} currency={row.currency} pct={row.yearChange} swing={row.yearSwing} isIncome={isIncome(row)} columnEnd={yearEnd}/>}
      </tr>)}</tbody>
    </table>
  </section>;
}
