import "server-only";
import {unstable_cache} from "next/cache";
import {z} from "zod";
import {parseShareQuote,type ShareQuote} from "@/lib/markets/share-quote";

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
