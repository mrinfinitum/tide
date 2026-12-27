// How much of the US grid's capacity is in use: the Federal Reserve's capacity utilisation for electric power
// generation, transmission and distribution (FRED CAPUTLG2211S), a monthly average. Pure: the Energy page's hero
// gauge shows exactly these numbers. A missing year-ago month gives null rather than a guess.
import {MAX_AGE_DAYS,periodsBefore,type SeriesPoint} from "@/lib/data/dashboard/series-metrics";

export const GRID_SYMBOL="CAPUTLG2211S";

export interface GridUse{
  /** Percent of capacity in use in the newest month. */
  percent:number;
  observedAt:string;
  /** Percentage-point change from the same month a year earlier. */
  yearChange:number|null;
  /** The highest and lowest month in the last twelve, newest included. */
  high:SeriesPoint;
  low:SeriesPoint;
  /** Percent of capacity not in use in the newest month. */
  headroom:number;
  stale:boolean;
  source:string;
}

/** The newest month's utilisation, its change on a year ago and the twelve-month range. History is newest first. */
export function gridUse(history:readonly SeriesPoint[]|undefined,now:Date):GridUse|null{
  const newest=history?.[0];
  if(!history||!newest)return null;
  const yearAgo=periodsBefore(history,12,"monthly");
  const year=history.slice(0,12);
  const high=year.reduce((a,b)=>b.value>a.value?b:a);
  const low=year.reduce((a,b)=>b.value<a.value?b:a);
  const age=(now.getTime()-Date.parse(`${newest.observationDate}T00:00:00Z`))/86_400_000;
  return {
    percent:newest.value,observedAt:newest.observationDate,
    yearChange:yearAgo?newest.value-yearAgo.value:null,
    high,low,headroom:100-newest.value,
    stale:age>MAX_AGE_DAYS.monthly,
    source:`FRED ${GRID_SYMBOL}`,
  };
}

export interface GaugeShare{key:string;share:number}
export interface GaugeNotch{index:number;filled:boolean;part:string|null}

/** Notches for the hero gauge: the share of capacity in use fills `count` notches, and the filled notches are split
 *  among power sources by their share of generation (largest remainder, so the split sums exactly to the filled
 *  count). Sources keep the order given. Shares need not sum to 100; they are scaled to the filled notches. */
export function gaugeNotches(percent:number,shares:readonly GaugeShare[],count=40):GaugeNotch[]{
  const filled=Math.max(0,Math.min(count,Math.round((percent/100)*count)));
  const total=shares.reduce((sum,part)=>sum+Math.max(0,part.share),0);
  const exact=shares.map((part)=>total>0?(Math.max(0,part.share)/total)*filled:0);
  const whole=exact.map(Math.floor);
  let left=filled-whole.reduce((sum,n)=>sum+n,0);
  // Hand the leftover notches to the largest fractional parts; ties go to the larger share.
  for(const i of exact.map((value,i)=>i).sort((a,b)=>(exact[b]-whole[b])-(exact[a]-whole[a])||shares[b].share-shares[a].share)){
    if(left<=0)break;
    whole[i]+=1;left-=1;
  }
  const owners=shares.flatMap((part,i)=>Array.from({length:whole[i]},()=>part.key));
  return Array.from({length:count},(_,index)=>({index,filled:index<filled,part:index<filled?owners[index]??null:null}));
}
