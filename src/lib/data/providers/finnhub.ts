import "server-only";
import {unstable_cache} from "next/cache";
import {z} from "zod";
import {parseShareQuote,type ShareQuote} from "@/lib/markets/share-quote";
import {parseFinnhubCandles,parseFinnhubLive,type LiveQuote} from "@/lib/markets/live-quote";
import type {PricePoint} from "@/lib/markets/price-history";

// Share prices from Finnhub (https://finnhub.io/docs/api), free tier: the latest quote and the 52-week range.
// Off until FINNHUB_API_KEY is set; the key is sent in a header, never in a URL, and never reaches the browser.
// Each symbol's answer is cached and shared by every page and visitor for QUOTE_TTL_SECONDS, which keeps a busy
// page well inside the free tier's 60 calls a minute.

const BASE="https://finnhub.io/api/v1";
export const QUOTE_TTL_SECONDS=15*60;

const quoteSchema=z.object({c:z.number().nullable().optional(),d:z.number().nullable().optional(),dp:z.number().nullable().optional(),pc:z.number().nullable().optional(),t:z.number().nullable().optional()}).passthrough();
const metricSchema=z.object({metric:z.record(z.string(),z.unknown()).optional()}).passthrough();

export const finnhubConfigured=()=>Boolean(process.env.FINNHUB_API_KEY);

async function get(path:string,params:Record<string,string>):Promise<unknown>{
  const response=await fetch(`${BASE}${path}?${new URLSearchParams(params)}`,{
    headers:{"X-Finnhub-Token":process.env.FINNHUB_API_KEY??""},cache:"no-store",signal:AbortSignal.timeout(10_000)});
  if(!response.ok)throw new Error(`Finnhub ${path} failed (${response.status})`);
  return response.json();
}

async function readQuote(symbol:string):Promise<ShareQuote|null>{
  const fetchedAt=new Date().toISOString();
  const [quote,metric]=await Promise.all([
    get("/quote",{symbol}).then((body)=>quoteSchema.parse(body)),
    get("/stock/metric",{symbol,metric:"all"}).then((body)=>metricSchema.parse(body).metric??{}).catch(()=>({})),
  ]);
  return parseShareQuote(symbol,quote,metric,fetchedAt);
}

const cachedQuote=unstable_cache(readQuote,["finnhub-quote"],{revalidate:QUOTE_TTL_SECONDS,tags:["finnhub-quote"]});

/** The latest quote for a US-listed symbol, or null when the key is not set, the symbol has no quote, or the call
 *  failed. A failure is never cached, so the next visit tries again. */
export async function loadShareQuote(symbol:string):Promise<ShareQuote|null>{
  if(!finnhubConfigured())return null;
  try{return await cachedQuote(symbol);}catch{return null;}
}

// The Prices tracker polls for live quotes. A shorter shared cache keeps them near real time while every visitor
// polling the same symbol costs one call per LIVE_STOCK_TTL_SECONDS: about 30 symbols in use at once stays inside
// the free tier's 60 calls a minute.
export const LIVE_STOCK_TTL_SECONDS=30;
const cachedLive=unstable_cache(async(symbol:string)=>parseFinnhubLive(`stock:${symbol}`,quoteSchema.parse(await get("/quote",{symbol})),new Date().toISOString()),
  ["finnhub-live-quote"],{revalidate:LIVE_STOCK_TTL_SECONDS,tags:["finnhub-quote"]});

/** The latest trade price for a US symbol, or null when the key is not set, the symbol is unknown or the call failed. */
export async function loadLiveStockQuote(symbol:string):Promise<LiveQuote|null>{
  if(!finnhubConfigured())return null;
  try{return await cachedLive(symbol);}catch{return null;}
}

// Daily closes since 1980 for the longer ranges. Finnhub sells candles on paid plans only for some accounts; an
// answer refusing access is treated as "no history", so the tile says so and nothing is estimated.
export const CANDLE_TTL_SECONDS=6*3600;
const candleSchema=z.object({s:z.string().optional(),c:z.array(z.unknown()).optional(),t:z.array(z.unknown()).optional()}).passthrough();
// A refusal (403) is cached like an empty answer, so a plan without candles is not asked again on every visit.
const readCandles=async(symbol:string,to:number)=>{
  const body=await get("/stock/candle",{symbol,resolution:"D",from:String(Date.UTC(1980,0,1)/1000),to:String(to)})
    .catch((error:unknown)=>{if(error instanceof Error&&error.message.includes("(403)"))return {s:"no_access"};throw error;});
  return parseFinnhubCandles(candleSchema.parse(body));
};
const cachedCandles=unstable_cache(readCandles,
  ["finnhub-daily-candles"],{revalidate:CANDLE_TTL_SECONDS,tags:["finnhub-candles"]});

/** Daily closes for a US symbol, oldest first; null when the key is not set, the plan has no candles or the call failed. */
export async function loadStockDailyPrices(symbol:string,now=new Date()):Promise<PricePoint[]|null>{
  if(!finnhubConfigured())return null;
  // "to" is rounded to the UTC day so the cache key holds all day.
  const to=Math.floor(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate()+1)/1000);
  try{const points=await cachedCandles(symbol,to);return points.length?points:null;}catch{return null;}
}
