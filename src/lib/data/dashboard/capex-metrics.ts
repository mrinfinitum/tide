// Capital spending cards from quarterly SEC figures (see providers/sec-capex.ts). Pure functions, tested.
import {isStale,percentageChange} from "@/lib/scoring/calculations";
import type {MetricDatum} from "@/lib/types/domain";
import {periodsBefore,usd,type SeriesPoint} from "./series-metrics";

export interface CapexPoint extends SeriesPoint{availableAt:string}
/** A quarterly filing is due within about 45 days of the quarter (90 for the annual report); beyond this the
 *  newest quarter is shown as stale. */
export const CAPEX_MAX_AGE_DAYS=150;
const DAY=86_400_000;
const billions=(dollars:number)=>dollars/1e9;
const fmtDate=(iso:string)=>new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"});

/** The sum of the four quarters ending `offset` quarters before the newest, or null if any is missing. */
export function trailingFour(history:readonly CapexPoint[],offset=0):number|null{
  let total=0;
  for(let i=offset;i<offset+4;i++){
    const point=i===0?history[0]:periodsBefore(history,i,"quarterly");
    if(!point)return null;
    total+=point.value;
  }
  return total;
}

export function capexCompanyMetric(company:{ticker:string;name:string},history:readonly CapexPoint[]|undefined,now:Date):MetricDatum|null{
  const newest=history?.[0];
  if(!history||!newest)return null;
  const yearAgo=periodsBefore(history,4,"quarterly");
  const yoy=percentageChange(newest.value,yearAgo?.value);
  const ttm=trailingFour(history);
  const stale=isStale(new Date(`${newest.observationDate}T00:00:00Z`),now,CAPEX_MAX_AGE_DAYS*DAY);
  const filed=newest.availableAt.slice(0,10);
  const context=`Quarter ended ${fmtDate(newest.observationDate)}, filed ${fmtDate(filed)}.${ttm===null?"":` Last four quarters: ${usd(billions(ttm))}.`}`;
  const base={id:`capex-${company.ticker.toLowerCase()}`,label:company.name,value:usd(billions(newest.value)),
    change:yoy===null?"Year-over-year change unavailable":`${yoy>=0?"+":""}${yoy.toFixed(0)}% on a year earlier`,
    source:"SEC filings",observedAt:newest.observationDate,freshness:stale?"stale" as const:"fresh" as const};
  if(stale)return{...base,context:`${context} A newer quarter should have been filed by now.`,trend:"Stale",direction:"flat",tone:"neutral"};
  return{...base,context,trend:yoy===null?"Latest quarter":yoy>0?"Spending more":yoy<0?"Spending less":"Unchanged",direction:yoy===null||yoy===0?"flat":yoy>0?"up":"down",tone:"neutral"};
}

/** The companies' combined spending over each one's latest four reported quarters (fiscal quarters differ by
 *  company). Null unless every company has four quarters. */
export function capexTotalMetric(histories:readonly (readonly CapexPoint[]|undefined)[],now:Date):MetricDatum|null{
  if(!histories.length)return null;
  const current=histories.map((history)=>history?trailingFour(history):null);
  if(current.some((value)=>value===null))return null;
  const prior=histories.map((history)=>trailingFour(history!,4));
  const total=current.reduce<number>((sum,value)=>sum+value!,0);
  const priorTotal=prior.some((value)=>value===null)?null:prior.reduce<number>((sum,value)=>sum+value!,0);
  const yoy=percentageChange(total,priorTotal);
  const newest=histories.map((history)=>history![0].observationDate).sort().at(-1)!;
  const oldest=histories.map((history)=>history![0].observationDate).sort()[0];
  const stale=isStale(new Date(`${oldest}T00:00:00Z`),now,CAPEX_MAX_AGE_DAYS*DAY);
  return{id:"capex-total",label:`All ${histories.length}, last 12 months`,value:usd(billions(total)),
    change:yoy===null?"Year-over-year change unavailable":`${yoy>=0?"+":""}${yoy.toFixed(0)}% on the 12 months before`,
    context:`The sum of each company's latest four reported quarters, ending between ${fmtDate(oldest)} and ${fmtDate(newest)}.`,
    trend:stale?"Stale":yoy===null?"Latest year":yoy>0?"Spending more":"Spending less",direction:stale||yoy===null?"flat":yoy>0?"up":"down",tone:"neutral",
    source:"SEC filings",observedAt:newest,freshness:stale?"stale":"fresh"};
}

export interface CapexByCompany{ticker:string;name:string;/** Dollars over the latest four reported quarters. */ttm:number;quarterEnded:string;stale:boolean}

/** Each company's spending over its latest four reported quarters, largest first, for the AI capital header's bars.
 *  A company without four consecutive quarters is left out rather than shown short. */
export function capexByCompany(companies:readonly {ticker:string;name:string}[],histories:readonly (readonly CapexPoint[]|undefined)[],now:Date):CapexByCompany[]{
  return companies.flatMap((company,i)=>{
    const history=histories[i];
    const ttm=history?trailingFour(history):null;
    if(!history||ttm===null)return [];
    const quarterEnded=history[0].observationDate;
    return [{ticker:company.ticker,name:company.name,ttm,quarterEnded,stale:isStale(new Date(`${quarterEnded}T00:00:00Z`),now,CAPEX_MAX_AGE_DAYS*DAY)}];
  }).sort((a,b)=>b.ttm-a.ttm);
}
