// Live prices and daily stock candles as the Prices tracker uses them, parsed from the providers' answers.
// Pure, so parsing is tested without the providers; the fetches live in src/lib/data/providers.

import type {PricePoint} from "./price-history";

export interface LiveQuote{
  /** assetKey: "coin:btc", "stock:AAPL". */
  key:string;
  price:number;
  /** When the provider says the price was set. */
  asOf:string;
  /** When this site fetched it. */
  fetchedAt:string;
  source:"Coinbase Exchange"|"Finnhub";
}

const positive=(value:unknown)=>{
  const n=typeof value==="string"?Number(value):typeof value==="number"?value:Number.NaN;
  return Number.isFinite(n)&&n>0?n:null;
};

/** Coinbase Exchange /products/{id}/ticker: {price:"…", time:"…"}. Null without a positive price and a time. */
export function parseCoinbaseTicker(key:string,body:{price?:unknown;time?:unknown},fetchedAt:string):LiveQuote|null{
  const price=positive(body.price);
  const time=typeof body.time==="string"&&!Number.isNaN(Date.parse(body.time))?new Date(body.time).toISOString():null;
  return price!==null&&time?{key,price,asOf:time,fetchedAt,source:"Coinbase Exchange"}:null;
}

/** Finnhub /quote: {c: price, t: unix seconds}. Finnhub answers an unknown symbol with zeros, which is null here. */
export function parseFinnhubLive(key:string,body:{c?:unknown;t?:unknown},fetchedAt:string):LiveQuote|null{
  const price=positive(body.c),t=positive(body.t);
  return price!==null&&t!==null?{key,price,asOf:new Date(t*1000).toISOString(),fetchedAt,source:"Finnhub"}:null;
}

/** Finnhub /stock/candle daily answer: {s:"ok", c:[closes], t:[unix seconds]} -> points oldest first. Anything
 *  but "ok", mismatched arrays or bad values give no points rather than a partial series. */
export function parseFinnhubCandles(body:{s?:unknown;c?:unknown;t?:unknown}):PricePoint[]{
  if(body.s!=="ok"||!Array.isArray(body.c)||!Array.isArray(body.t)||body.c.length!==body.t.length)return [];
  const points:PricePoint[]=[];
  for(let i=0;i<body.c.length;i++){
    const price=positive(body.c[i]),t=positive(body.t[i]);
    if(price===null||t===null)return [];
    points.push({date:new Date(t*1000).toISOString().slice(0,10),price});
  }
  return points.sort((a,b)=>a.date.localeCompare(b.date)).filter((p,i,all)=>i===all.length-1||all[i+1].date!==p.date);
}

/** A live price older than this is shown as stale. Crypto trades all day; stock quotes stop when the market
 *  closes, so for stocks it is only a note after hours. */
export const LIVE_STALE_AFTER_MINUTES=30;
export const liveStale=(quote:LiveQuote,now:Date)=>(now.getTime()-Date.parse(quote.asOf))/60_000>LIVE_STALE_AFTER_MINUTES;
