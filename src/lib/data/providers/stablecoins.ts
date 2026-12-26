// The one place that knows where stablecoin supply and prices come from. Everything else (the ingest job, the
// Stablecoins page, the home widget, the Economy page) reads the provider-neutral symbols this file declares, so
// changing the source means replacing this file (and nothing else).
//
// Source today: Coin Metrics Community API (free, daily, no key). DefiLlama would cover more coins and chains,
// but its terms forbid republishing its data without written permission, which has been requested.
// Coverage, stated on the page:
//   - Full supply and a daily reference price for USDT, USDC and DAI.
//   - Supply on Ethereum, Tron, Avalanche C-Chain and Omni for USDT and USDC; PYUSD, USDe and FDUSD on Ethereum only.
//   - Not covered: USDS, RLUSD, USDG, USD1 and other coins; Solana, Base, BNB Chain, Arbitrum and other chains.
// Supply is Coin Metrics' current supply (SplyCur), in tokens; each token is meant to be worth one US dollar.

import {z} from "zod";
import type {NormalizedObservation} from "@/lib/data/types";

export interface StablecoinCoin{key:string;name:string;issuer:string}
export interface StablecoinChain{key:string;name:string}
export interface StablecoinIndicator{symbol:string;name:string;unit:"tokens"|"usd";description:string}

export const STABLECOIN_SOURCE={
  /** data_sources.slug the stored series belong to. */
  slug:"coinmetrics-community",
  name:"Coin Metrics Community",
  url:"https://coinmetrics.io/",
  credit:"Coin Metrics Community data",
} as const;

/** Coins whose full supply and price the source covers; the total is their sum. */
export const STABLECOIN_COINS:readonly StablecoinCoin[]=[
  {key:"USDT",name:"Tether USD",issuer:"Tether"},
  {key:"USDC",name:"USD Coin",issuer:"Circle"},
  {key:"DAI",name:"Dai",issuer:"Sky (formerly MakerDAO)"},
];
export const STABLECOIN_CHAINS:readonly StablecoinChain[]=[
  {key:"ETHEREUM",name:"Ethereum"},
  {key:"TRON",name:"Tron"},
  {key:"AVALANCHE",name:"Avalanche C-Chain"},
  {key:"OMNI",name:"Omni (Bitcoin)"},
];
/** Coins the source has only on some chains: shown in the chain table, never added to the total. */
export const CHAIN_ONLY_COINS:readonly StablecoinCoin[]=[
  {key:"PYUSD",name:"PayPal USD",issuer:"Paxos"},
  {key:"USDE",name:"Ethena USDe",issuer:"Ethena"},
  {key:"FDUSD",name:"First Digital USD",issuer:"First Digital"},
];
export const NOT_COVERED={coins:["USDS","RLUSD","USDG","USD1"],chains:["Solana","Base","BNB Chain","Arbitrum"]} as const;

export const supplySymbol=(coin:string)=>`STABLE_SUPPLY_${coin}`;
export const priceSymbol=(coin:string)=>`STABLE_PRICE_${coin}`;
export const chainSymbol=(coin:string,chain:string)=>`STABLE_CHAIN_${coin}_${chain}`;
/** The sum of the covered coins' supply, stored once a day when every coin has an observation. */
export const TOTAL_SUPPLY_SYMBOL="STABLE_SUPPLY_TOTAL";

/** Coin Metrics asset ids for each stored series. */
const SUPPLY_ASSETS:Record<string,string>={USDT:"usdt",USDC:"usdc",DAI:"dai"};
const CHAIN_ASSETS:{coin:string;chain:string;asset:string}[]=[
  {coin:"USDT",chain:"ETHEREUM",asset:"usdt_eth"},{coin:"USDT",chain:"TRON",asset:"usdt_trx"},{coin:"USDT",chain:"AVALANCHE",asset:"usdt_avaxc"},{coin:"USDT",chain:"OMNI",asset:"usdt_omni"},
  {coin:"USDC",chain:"ETHEREUM",asset:"usdc_eth"},{coin:"USDC",chain:"TRON",asset:"usdc_trx"},{coin:"USDC",chain:"AVALANCHE",asset:"usdc_avaxc"},
  {coin:"PYUSD",chain:"ETHEREUM",asset:"pyusd_eth"},{coin:"USDE",chain:"ETHEREUM",asset:"usde_eth"},{coin:"FDUSD",chain:"ETHEREUM",asset:"fdusd_eth"},
];
export const CHAIN_HOLDINGS=CHAIN_ASSETS.map(({coin,chain})=>({coin,chain}));

const coinName=(key:string)=>[...STABLECOIN_COINS,...CHAIN_ONLY_COINS].find((coin)=>coin.key===key)?.name??key;
const chainName=(key:string)=>STABLECOIN_CHAINS.find((chain)=>chain.key===key)?.name??key;

/** Every stored series, for registering indicators. */
export const STABLECOIN_INDICATORS:readonly StablecoinIndicator[]=[
  {symbol:TOTAL_SUPPLY_SYMBOL,name:`Stablecoin supply: ${STABLECOIN_COINS.map((c)=>c.key).join(" + ")}`,unit:"tokens",description:`Sum of current supply of ${STABLECOIN_COINS.map((c)=>c.key).join(", ")} from ${STABLECOIN_SOURCE.name}, on days every coin has a value.`},
  ...STABLECOIN_COINS.map((coin)=>({symbol:supplySymbol(coin.key),name:`${coin.name} supply`,unit:"tokens" as const,description:`Current supply of ${coin.key} across all chains (${STABLECOIN_SOURCE.name} SplyCur).`})),
  ...STABLECOIN_COINS.map((coin)=>({symbol:priceSymbol(coin.key),name:`${coin.name} price`,unit:"usd" as const,description:`Daily reference rate of ${coin.key} in US dollars (${STABLECOIN_SOURCE.name} ReferenceRateUSD).`})),
  ...CHAIN_ASSETS.map(({coin,chain})=>({symbol:chainSymbol(coin,chain),name:`${coinName(coin)} on ${chainName(chain)}`,unit:"tokens" as const,description:`Current supply of ${coin} on ${chainName(chain)} (${STABLECOIN_SOURCE.name} SplyCur).`})),
];

const rowSchema=z.object({asset:z.string(),time:z.string(),SplyCur:z.string().nullish(),ReferenceRateUSD:z.string().nullish()}).passthrough();
const responseSchema=z.object({data:z.array(rowSchema),next_page_url:z.string().nullish()});
export type CoinMetricsRow=z.infer<typeof rowSchema>;

const BY_SUPPLY_ASSET=new Map(Object.entries(SUPPLY_ASSETS).map(([coin,asset])=>[asset,coin]));
const BY_CHAIN_ASSET=new Map(CHAIN_ASSETS.map((entry)=>[entry.asset,entry]));

/** Rows from the API → observations under this file's symbols. Unparseable or missing values are skipped, never filled. */
export function toObservations(rows:readonly CoinMetricsRow[],fetchedAt:string):NormalizedObservation[]{
  const out:NormalizedObservation[]=[];
  const push=(symbol:string,raw:string|null|undefined,time:string)=>{const value=typeof raw==="string"?Number(raw):Number.NaN;if(Number.isFinite(value)&&value>=0)out.push({symbol,observationDate:time.slice(0,10),releaseDate:null,availableAt:fetchedAt,value,revisionNumber:0,sourceTimestamp:time});};
  for(const row of rows){
    const coin=BY_SUPPLY_ASSET.get(row.asset);
    if(coin){push(supplySymbol(coin),row.SplyCur,row.time);push(priceSymbol(coin),row.ReferenceRateUSD,row.time);continue;}
    const chain=BY_CHAIN_ASSET.get(row.asset);
    if(chain)push(chainSymbol(chain.coin,chain.chain),row.SplyCur,row.time);
  }
  return out;
}

/** The daily total of the covered coins, only on dates where every one of them has a supply observation. */
export function totalObservations(observations:readonly NormalizedObservation[]):NormalizedObservation[]{
  const wanted=new Set(STABLECOIN_COINS.map((coin)=>supplySymbol(coin.key)));
  const byDate=new Map<string,NormalizedObservation[]>();
  for(const o of observations)if(wanted.has(o.symbol)){const list=byDate.get(o.observationDate)??[];list.push(o);byDate.set(o.observationDate,list);}
  return [...byDate.entries()].sort(([a],[b])=>a.localeCompare(b)).flatMap(([date,list])=>new Set(list.map((o)=>o.symbol)).size===wanted.size
    ?[{symbol:TOTAL_SUPPLY_SYMBOL,observationDate:date,releaseDate:null,availableAt:list[0].availableAt,value:list.reduce((sum,o)=>sum+o.value,0),revisionNumber:0,sourceTimestamp:list[0].sourceTimestamp}]:[]);
}

const BASE="https://community-api.coinmetrics.io/v4/timeseries/asset-metrics";

async function fetchAll(assets:string[],metrics:string,startDate:string):Promise<CoinMetricsRow[]>{
  const rows:CoinMetricsRow[]=[];
  let url:string|null=`${BASE}?${new URLSearchParams({assets:assets.join(","),metrics,frequency:"1d",start_time:startDate,page_size:"10000"})}`;
  for(let page=0;url&&page<20;page++){
    const response:Response=await fetch(url,{signal:AbortSignal.timeout(30_000),cache:"no-store"});
    if(!response.ok)throw new Error(`Coin Metrics stablecoin request failed (${response.status})`);
    const parsed=responseSchema.safeParse(await response.json());
    if(!parsed.success)throw new Error("Coin Metrics returned an invalid stablecoin response");
    rows.push(...parsed.data.data);
    url=parsed.data.next_page_url??null;
  }
  return rows;
}

/** Every series this source provides from `startDate`, plus the derived total. */
export async function fetchStablecoinObservations(startDate:string):Promise<NormalizedObservation[]>{
  const fetchedAt=new Date().toISOString();
  const [coins,chains]=await Promise.all([
    fetchAll(Object.values(SUPPLY_ASSETS),"SplyCur,ReferenceRateUSD",startDate),
    fetchAll(CHAIN_ASSETS.map((entry)=>entry.asset),"SplyCur",startDate),
  ]);
  const observations=toObservations([...coins,...chains],fetchedAt);
  return [...observations,...totalObservations(observations)];
}
