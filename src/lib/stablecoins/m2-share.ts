// Stablecoin supply as a share of the US money supply (M2), for the Economy page's money pillar.
// Method, reproducible from the two stored series: for the month of the newest M2 observation, divide the
// stablecoin supply on the last day of that month we have (M2 is a monthly average, published weeks later) by
// M2 for that month; compare with the same reading twelve months earlier. Histories are newest first.

import {isStale} from "@/lib/scoring/calculations";
import {MAX_AGE_DAYS,type SeriesPoint} from "@/lib/data/dashboard/series-metrics";
import type {MetricDatum} from "@/lib/types/domain";
import {STABLECOIN_SUPPLY} from "./symbols";

export const STABLECOIN_SUPPLY_SYMBOL=STABLECOIN_SUPPLY.symbol;

const monthOf=(date:string)=>date.slice(0,7);
function shiftMonth(month:string,by:number){const [y,m]=month.split("-").map(Number);const total=y*12+(m-1)+by;return `${Math.floor(total/12)}-${String(total%12+1).padStart(2,"0")}`;}

/** Supply (USD) on the last stored day of a month, or null when that month has no observation. */
export function supplyAtMonthEnd(supply:readonly SeriesPoint[],month:string):SeriesPoint|null{
  return supply.find((point)=>monthOf(point.observationDate)===month)??null;
}

/** Share of M2 (in percent) for one month; M2 is stored in billions of dollars. */
export function shareOfM2(supply:readonly SeriesPoint[],m2:readonly SeriesPoint[],month:string):{share:number;supplyDate:string;m2Date:string}|null{
  const s=supplyAtMonthEnd(supply,month);
  const money=m2.find((point)=>monthOf(point.observationDate)===month);
  if(!s||!money||money.value<=0)return null;
  return {share:s.value/(money.value*1e9)*100,supplyDate:s.observationDate,m2Date:money.observationDate};
}

export function stablecoinShareMetric(supply:readonly SeriesPoint[]|undefined,m2:readonly SeriesPoint[]|undefined,now:Date):MetricDatum|null{
  const newestM2=m2?.[0];
  if(!supply?.length||!m2||!newestM2)return null;
  const month=monthOf(newestM2.observationDate);
  const current=shareOfM2(supply,m2,month);
  if(!current)return null;
  const yearAgo=shareOfM2(supply,m2,shiftMonth(month,-12));
  const diff=yearAgo?current.share-yearAgo.share:null;
  const stale=isStale(new Date(`${supply[0].observationDate}T00:00:00Z`),now,2*86_400_000)||isStale(new Date(`${newestM2.observationDate}T00:00:00Z`),now,MAX_AGE_DAYS.monthly*86_400_000);
  const context=`${STABLECOIN_SUPPLY.label} on ${current.supplyDate} divided by M2 for ${month}. Stablecoins are not counted in M2; this only compares their size.`;
  return {
    id:"stablecoin-m2",label:"Stablecoins as a share of M2",value:`${current.share.toFixed(2)}%`,
    change:diff===null?"1Y change unavailable":`${diff>=0?"+":"−"}${Math.abs(diff).toFixed(2)} pp 1Y`,
    trend:stale?"Stale":diff===null?"Observed":diff>0?"Growing":diff<0?"Shrinking":"Unchanged",
    direction:stale||diff===null||diff===0?"flat":diff>0?"up":"down",tone:"neutral",
    context:stale?`${context} One of the two series is older than its usual lag allows.`:context,
    source:`${STABLECOIN_SUPPLY.source} · FRED M2SL`,observedAt:current.supplyDate,freshness:stale?"stale":"fresh",
  };
}
