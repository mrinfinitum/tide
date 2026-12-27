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
