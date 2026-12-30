import "server-only";
import {unstable_cache} from "next/cache";
import {coinById,type Asset} from "@/lib/markets/assets";
import {parseCoinbaseTicker,type LiveQuote} from "@/lib/markets/live-quote";

// Live coin prices from Coinbase Exchange's public ticker (no key). Each product's answer is cached and shared by
// every visitor for LIVE_COIN_TTL_SECONDS, so polling tiles cost at most one call per coin per window. Coinbase's
// public limit is 10 requests a second per IP, far above this.

export const LIVE_COIN_TTL_SECONDS=10;

async function readTicker(product:string,key:string):Promise<LiveQuote|null>{
  const fetchedAt=new Date().toISOString();
  const response=await fetch(`https://api.exchange.coinbase.com/products/${encodeURIComponent(product)}/ticker`,{
    headers:{"user-agent":"Frontier Drift prices"},cache:"no-store",signal:AbortSignal.timeout(8_000)});
  if(!response.ok)throw new Error(`Coinbase ticker ${product} failed (${response.status})`);
  return parseCoinbaseTicker(key,await response.json() as {price?:unknown;time?:unknown},fetchedAt);
}

const cachedTicker=unstable_cache(readTicker,["coinbase-live-ticker"],{revalidate:LIVE_COIN_TTL_SECONDS,tags:["coinbase-live-ticker"]});

/** The live price of a listed coin, or null when the call failed (failures are not cached). */
export async function loadLiveCoinQuote(asset:Asset):Promise<LiveQuote|null>{
  const coin=asset.kind==="coin"?coinById(asset.code):undefined;
  if(!coin)return null;
  try{return await cachedTicker(coin.product,`coin:${coin.id}`);}catch{return null;}
}
