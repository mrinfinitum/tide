// Standard chart ranges (1M to All) over a daily price series: where each range starts, its change, and a short
// line to draw. Computed on the server; the tile only picks a range and, when a live price arrives, re-bases the
// change with changePercent. Pure, so every figure is unit-tested.

import type {PricePoint} from "./price-history";

export type RangeKey="1m"|"3m"|"6m"|"ytd"|"1y"|"2y"|"5y"|"all";
export const RANGES:readonly {key:RangeKey;label:string;months?:number}[]=[
  {key:"1m",label:"1M",months:1},{key:"3m",label:"3M",months:3},{key:"6m",label:"6M",months:6},{key:"ytd",label:"YTD"},
  {key:"1y",label:"1Y",months:12},{key:"2y",label:"2Y",months:24},{key:"5y",label:"5Y",months:60},{key:"all",label:"All"},
];
export const DEFAULT_RANGE:RangeKey="1y";
/** Points kept in each range's line: enough for a tile-sized chart. */
export const LINE_POINTS=120;

export interface RangeView{
  key:RangeKey;
  /** The close the range is measured from: the last daily point on or before the range's start. */
  base:PricePoint;
  latest:PricePoint;
  changePercent:number;
  line:PricePoint[];
}

const DAY=86_400_000;
const iso=(ms:number)=>new Date(ms).toISOString().slice(0,10);

/** The first day of a range ending on `latest` (YYYY-MM-DD). Month steps keep the day, clamped to the month's
 *  length (31 March minus one month is 28 or 29 February); YTD starts on 31 December. "all" has no start. */
export function rangeStart(key:RangeKey,latest:string):string|null{
  if(key==="all")return null;
  const [y,m,d]=latest.split("-").map(Number);
  // The year to date is measured from the last close of the year before.
  if(key==="ytd")return `${y-1}-12-31`;
  const months=RANGES.find((range)=>range.key===key)!.months!;
  const index=y*12+(m-1)-months;
  const year=Math.floor(index/12),month=index%12;
  const last=new Date(Date.UTC(year,month+1,0)).getUTCDate();
  return iso(Date.UTC(year,month,Math.min(d,last)));
}

/** (to - from) / from in percent, or null when `from` is not a positive number. */
export function changePercent(from:number,to:number):number|null{
  if(!Number.isFinite(from)||!Number.isFinite(to)||from<=0)return null;
  return (to-from)/from*100;
}

/** The points of a range, starting with its base. Null when the series does not reach back to the range's start
 *  (a coin listed two years ago has no 5Y), except "all", which is the whole series. */
export function sliceRange(points:readonly PricePoint[],key:RangeKey):PricePoint[]|null{
  if(points.length<2)return null;
  const start=rangeStart(key,points.at(-1)!.date);
  if(start===null)return [...points];
  let base=-1;
  for(let i=points.length-1;i>=0;i--)if(points[i].date<=start){base=i;break;}
  // A base more than a week before the start means a gap in the data, not a usable close.
  if(base<0||Date.parse(`${start}T00:00:00Z`)-Date.parse(`${points[base].date}T00:00:00Z`)>7*DAY)return null;
  const slice=points.slice(base);
  return slice.length>=2?slice:null;
}

/** At most `max` points, evenly spaced, always keeping the first and last. */
export function thinLine(points:readonly PricePoint[],max=LINE_POINTS):PricePoint[]{
  if(points.length<=max)return [...points];
  const step=(points.length-1)/(max-1);
  return Array.from({length:max},(_,i)=>points[Math.round(i*step)]);
}

/** Every range the series covers, in RANGES order. */
export function rangeViews(points:readonly PricePoint[]):RangeView[]{
  return RANGES.flatMap(({key})=>{
    const slice=sliceRange(points,key);
    if(!slice)return [];
    const base=slice[0],latest=slice.at(-1)!;
    const change=changePercent(base.price,latest.price);
    return change===null?[]:[{key,base,latest,changePercent:change,line:thinLine(slice)}];
  });
}

/** A daily series with a live price on top: the live price replaces today's point or is added after the last
 *  close, so charts end at the live price. Older live prices than the last close are ignored. */
export function withLivePrice(points:readonly PricePoint[],live:{price:number;asOf:string}|null):PricePoint[]{
  if(!live||!(live.price>0)||!points.length)return [...points];
  const date=live.asOf.slice(0,10),last=points.at(-1)!;
  if(date<last.date)return [...points];
  return date===last.date?[...points.slice(0,-1),{date,price:live.price}]:[...points,{date,price:live.price}];
}
