import "server-only";
import {unstable_cache} from "next/cache";
import {z} from "zod";
import {parsePriceRows,priceHistory,type PriceHistory,type PricePoint} from "@/lib/markets/price-history";

// A crypto asset's daily USD price for the past year from Coin Metrics' free community API (no key), cached and
// shared for PRICE_TTL_SECONDS: the series gains one point a day.

export const PRICE_TTL_SECONDS=6*3600;
const BASE="https://community-api.coinmetrics.io/v4/timeseries/asset-metrics";
const schema=z.object({data:z.array(z.object({time:z.string(),PriceUSD:z.string().optional()}).passthrough())});

async function readPoints(asset:string,startDate:string,pageSize:number):Promise<PricePoint[]>{
  const params=new URLSearchParams({assets:asset,metrics:"PriceUSD",frequency:"1d",start_time:startDate,page_size:String(pageSize)});
  const response=await fetch(`${BASE}?${params}`,{cache:"no-store",signal:AbortSignal.timeout(15_000)});
  if(!response.ok)throw new Error(`Coin Metrics price request failed (${response.status})`);
  return parsePriceRows(schema.parse(await response.json()).data);
}

async function readHistory(asset:string,startDate:string):Promise<PriceHistory|null>{
  return priceHistory(await readPoints(asset,startDate,1000));
}

const cachedHistory=unstable_cache(readHistory,["coinmetrics-price-history"],{revalidate:PRICE_TTL_SECONDS,tags:["coinmetrics-price-history"]});

/** The past year of daily prices for a Coin Metrics asset id ("btc", "eth"), or null if the call failed. */
export async function loadPriceHistory(asset:string,now=new Date()):Promise<PriceHistory|null>{
  const start=new Date(now.getTime()-372*86_400_000).toISOString().slice(0,10);
  try{return await cachedHistory(asset,start);}catch{return null;}
}

// Every daily price since the asset's first one, for the Prices tracker's longer ranges (5Y, All). Bitcoin's series
// starts in 2010, about 6,000 days, inside one 10,000-row page. Empty when Coin Metrics has no price for the asset.
const ALL_SINCE="2009-01-01";
const cachedAll=unstable_cache((asset:string)=>readPoints(asset,ALL_SINCE,10_000),["coinmetrics-price-all"],{revalidate:PRICE_TTL_SECONDS,tags:["coinmetrics-price-history"]});

/** All daily USD prices for a Coin Metrics asset id, oldest first, or null if the call failed. */
export async function loadAllDailyPrices(asset:string):Promise<PricePoint[]|null>{
  try{return await cachedAll(asset);}catch{return null;}
}
