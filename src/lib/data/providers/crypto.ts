import "server-only";
import { z } from "zod";
import type { NormalizedObservation } from "@/lib/data/types";

const coinMetricsRowSchema=z.object({asset:z.string(),time:z.string(),PriceUSD:z.string().optional(),CapMVRVCur:z.string().optional(),HashRate:z.string().optional(),SplyCur:z.string().optional(),SplyExNtv:z.string().optional(),CapMrktCurUSD:z.string().optional()}).passthrough();
const coinMetricsResponseSchema=z.object({data:z.array(coinMetricsRowSchema),next_page_url:z.string().nullable().optional()});
const tickerSchema=z.object({price:z.string(),volume:z.string(),time:z.string(),bid:z.string(),ask:z.string()});
const metricSymbols={PriceUSD:"BTC_PRICE_USD_CM",CapMVRVCur:"BTC_MVRV",HashRate:"BTC_HASH_RATE",SplyCur:"BTC_SUPPLY",SplyExNtv:"BTC_EXCHANGE_SUPPLY"} as const;

export class CoinMetricsCommunityProvider {
  readonly id="coinmetrics-community";
  private readonly baseUrl="https://community-api.coinmetrics.io/v4";
  async fetchBitcoinMetrics(startDate:string):Promise<NormalizedObservation[]>{
    const fetchedAt=new Date().toISOString();const params=new URLSearchParams({assets:"btc",metrics:Object.keys(metricSymbols).join(","),frequency:"1d",start_time:startDate,page_size:"10000"});
    const response=await fetch(`${this.baseUrl}/timeseries/asset-metrics?${params}`,{signal:AbortSignal.timeout(30_000),cache:"no-store"});if(!response.ok)throw new Error(`Coin Metrics request failed (${response.status})`);
    const parsed=coinMetricsResponseSchema.safeParse(await response.json());if(!parsed.success)throw new Error("Coin Metrics returned an invalid Bitcoin response");
    return parsed.data.data.flatMap((row)=>Object.entries(metricSymbols).flatMap(([metric,symbol])=>{const raw=row[metric];const value=typeof raw==="string"?Number(raw):Number.NaN;if(!Number.isFinite(value))return[];return[{symbol,observationDate:row.time.slice(0,10),releaseDate:null,availableAt:fetchedAt,value,revisionNumber:0,sourceTimestamp:row.time}];}));
  }
  async fetchCoreStablecoinMarketCap(startDate:string):Promise<NormalizedObservation[]>{
    const fetchedAt=new Date().toISOString();const params=new URLSearchParams({assets:"usdt,usdc,dai",metrics:"CapMrktCurUSD",frequency:"1d",start_time:startDate,page_size:"10000"});
    const response=await fetch(`${this.baseUrl}/timeseries/asset-metrics?${params}`,{signal:AbortSignal.timeout(30_000),cache:"no-store"});if(!response.ok)throw new Error(`Coin Metrics stablecoin request failed (${response.status})`);
    const parsed=coinMetricsResponseSchema.safeParse(await response.json());if(!parsed.success)throw new Error("Coin Metrics returned an invalid stablecoin response");
    const byDate=new Map<string,Map<string,number>>();for(const row of parsed.data.data){const value=Number(row.CapMrktCurUSD);if(!Number.isFinite(value))continue;const date=row.time.slice(0,10);const assets=byDate.get(date)??new Map<string,number>();assets.set(row.asset,value);byDate.set(date,assets);}
    return [...byDate.entries()].flatMap(([date,assets])=>assets.size===3?[{symbol:"CORE_STABLECOIN_MCAP",observationDate:date,releaseDate:null,availableAt:fetchedAt,value:[...assets.values()].reduce((sum,item)=>sum+item,0),revisionNumber:0,sourceTimestamp:`${date}T00:00:00Z`}]:[]);
  }
}

export interface CoinbaseTicker { price:number; volume:number; bid:number; ask:number; time:string; fetchedAt:string; }
export class CoinbaseExchangeProvider {
  readonly id="coinbase-exchange";
  async fetchBtcUsdTicker():Promise<CoinbaseTicker>{const fetchedAt=new Date().toISOString();const response=await fetch("https://api.exchange.coinbase.com/products/BTC-USD/ticker",{headers:{"user-agent":"TIDE Macro Intelligence"},signal:AbortSignal.timeout(15_000),cache:"no-store"});if(!response.ok)throw new Error(`Coinbase ticker request failed (${response.status})`);const parsed=tickerSchema.safeParse(await response.json());if(!parsed.success)throw new Error("Coinbase returned an invalid ticker response");const price=Number(parsed.data.price),volume=Number(parsed.data.volume),bid=Number(parsed.data.bid),ask=Number(parsed.data.ask);if(![price,volume,bid,ask].every(Number.isFinite))throw new Error("Coinbase ticker contained a non-finite value");return{price,volume,bid,ask,time:parsed.data.time,fetchedAt};}
}

export const cryptoProviderStatus={connected:true,providers:["Coinbase Exchange","Coin Metrics Community"],limitations:["ETF flows unavailable","Derivatives data unavailable","Long-term holder supply unavailable"]} as const;
