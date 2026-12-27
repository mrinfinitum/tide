// A share quote as the Tracker shows it, built from a market-data provider's answer. Pure, so it can be tested
// without the provider; src/lib/data/providers/finnhub.ts fetches the raw answer.

export interface ShareQuote{
  symbol:string;
  price:number;
  previousClose:number|null;
  change:number|null;
  changePercent:number|null;
  /** When the price was set (the provider's timestamp), or null if the provider gave none. */
  asOf:string|null;
  /** When this site fetched it. */
  fetchedAt:string;
  week52:{high:number;low:number;highDate:string|null;lowDate:string|null}|null;
  /** Where the price sits in the 52-week range, 0 (the low) to 1 (the high). */
  rangePosition:number|null;
}

const num=(value:unknown)=>typeof value==="number"&&Number.isFinite(value)?value:null;
const day=(value:unknown)=>typeof value==="string"&&/^\d{4}-\d{2}-\d{2}/.test(value)?value.slice(0,10):null;

/** A quote from Finnhub's /quote and /stock/metric answers. Null when there is no price: Finnhub answers an
 *  unknown symbol with zeros rather than an error. */
export function parseShareQuote(symbol:string,quote:{c?:number|null;d?:number|null;dp?:number|null;pc?:number|null;t?:number|null},metric:Record<string,unknown>,fetchedAt:string):ShareQuote|null{
  const price=num(quote.c);
  if(price===null||price<=0)return null;
  const previousClose=num(quote.pc)&&quote.pc!>0?quote.pc!:null;
  const change=num(quote.d)??(previousClose!==null?price-previousClose:null);
  const changePercent=num(quote.dp)??(previousClose!==null?(price-previousClose)/previousClose*100:null);
  const t=num(quote.t);
  const high=num(metric["52WeekHigh"]),low=num(metric["52WeekLow"]);
  const week52=high!==null&&low!==null&&high>0&&low>0&&high>=low
    ?{high,low,highDate:day(metric["52WeekHighDate"]),lowDate:day(metric["52WeekLowDate"])}:null;
  // The quote can move past a range that was computed earlier in the day; clamp so the marker stays on the bar.
  const rangePosition=week52?(week52.high===week52.low?1:Math.min(1,Math.max(0,(price-week52.low)/(week52.high-week52.low)))):null;
  return {symbol,price,previousClose,change,changePercent,asOf:t&&t>0?new Date(t*1000).toISOString():null,fetchedAt,week52,rangePosition};
}

/** A quote whose price is more than this many days old: markets close for weekends and holidays, so up to four
 *  days is normal. */
export const QUOTE_STALE_AFTER_DAYS=4;
export function quoteStale(quote:ShareQuote,now:Date):boolean{
  const at=quote.asOf??quote.fetchedAt;
  return (now.getTime()-Date.parse(at))/86_400_000>QUOTE_STALE_AFTER_DAYS;
}
