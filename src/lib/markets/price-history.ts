// A daily price history as the Tracker shows it: the latest price, its change over 30 days and a year, and the
// year's high and low. Pure, so it can be tested without the provider.

export interface PricePoint{date:string;price:number}
export interface PriceHistory{
  points:PricePoint[];
  latest:PricePoint;
  change30d:number|null;
  change1y:number|null;
  high:PricePoint;
  low:PricePoint;
}

/** Points from Coin Metrics rows ({time, PriceUSD}), oldest first, skipping any that are not a positive number. */
export function parsePriceRows(rows:readonly {time?:unknown;PriceUSD?:unknown}[]):PricePoint[]{
  return rows.flatMap((row)=>{
    const price=typeof row.PriceUSD==="string"?Number(row.PriceUSD):Number.NaN;
    return typeof row.time==="string"&&Number.isFinite(price)&&price>0?[{date:row.time.slice(0,10),price}]:[];
  }).sort((a,b)=>a.date.localeCompare(b.date));
}

const DAY=86_400_000;
/** The point on or just before `days` before the latest (within a week), for a change over that span. */
function pointBefore(points:readonly PricePoint[],days:number):PricePoint|null{
  const target=Date.parse(`${points.at(-1)!.date}T00:00:00Z`)-days*DAY;
  for(let i=points.length-1;i>=0;i--){
    const at=Date.parse(`${points[i].date}T00:00:00Z`);
    if(at<=target)return target-at<=7*DAY?points[i]:null;
  }
  return null;
}

export function priceHistory(points:readonly PricePoint[]):PriceHistory|null{
  if(!points.length)return null;
  const latest=points.at(-1)!;
  const change=(before:PricePoint|null)=>before?(latest.price-before.price)/before.price*100:null;
  let high=points[0],low=points[0];
  for(const point of points){if(point.price>high.price)high=point;if(point.price<low.price)low=point;}
  return {points:[...points],latest,change30d:change(pointBefore(points,30)),change1y:change(pointBefore(points,365)),high,low};
}

/** Daily data that has not reached the latest finished day within this many days is flagged. */
export const PRICE_STALE_AFTER_DAYS=3;
export const priceStale=(history:PriceHistory,now:Date)=>(now.getTime()-Date.parse(`${history.latest.date}T00:00:00Z`))/DAY>PRICE_STALE_AFTER_DAYS;
