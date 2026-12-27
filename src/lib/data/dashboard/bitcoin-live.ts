import "server-only";
import type {MetricDatum} from "@/lib/types/domain";
import {bitcoinMetrics} from "@/lib/mock/pages";
import {getFredHistoriesCached} from "@/lib/data/cached-reads";
import type {StoredFredObservation} from "@/lib/data/repositories/fred-observations";
import {databaseTimestampString,queryRows} from "@/lib/db/server";
import {absoluteChange,movingAverage,percentageChange,realizedPriceFromMvrv} from "@/lib/scoring/calculations";
import {calculateLiveScores} from "@/lib/scoring/live-scores";
import type {CalculatedScore} from "@/lib/scoring/engine";
import {CoinbaseExchangeProvider} from "@/lib/data/providers/crypto";
import type {BtcSpotQuote} from "@/lib/types/markets";

type Histories=Map<string,StoredFredObservation[]>;
const latest=(histories:Histories,symbol:string)=>histories.get(symbol)?.[0];
const pct=(histories:Histories,symbol:string,offset:number)=>percentageChange(latest(histories,symbol)?.value,histories.get(symbol)?.[offset]?.value);
const fmtPct=(value:number|null)=>value===null?"Unavailable":`${value>=0?"+":""}${value.toFixed(1)}%`;
const update=(metrics:MetricDatum[],id:string,values:Partial<MetricDatum>)=>{const metric=metrics.find((item)=>item.id===id);if(metric)Object.assign(metric,values);};
const trend=(change:number|null,positiveUp=true)=>({direction:change===null||Math.abs(change)<.001?"flat" as const:change>0?"up" as const:"down" as const,tone:change===null?"neutral" as const:(change>0)===positiveUp?"positive" as const:"negative" as const});
const source=(observation:StoredFredObservation)=>({source:"Coin Metrics",observedAt:observation.observationDate});

export async function getLatestBtcSpot(){try{const rows=await queryRows<{close:number|string;price_date:string|Date;available_at:string|Date;volume:number|string|null}>(`select price.close,price.price_date,price.available_at,price.volume
  from public.asset_prices price join public.assets asset on asset.id=price.asset_id
  where asset.symbol=$1 order by price.price_date desc limit 1`,["BTC"]);const price=rows[0];if(!price)return null;return{price:Number(price.close),priceDate:databaseTimestampString(price.price_date),availableAt:databaseTimestampString(price.available_at),volume:price.volume===null?null:Number(price.volume)};}catch{return null;}}

export async function loadBitcoinPageData():Promise<{metrics:MetricDatum[];opportunityScore:CalculatedScore|null;spotQuote:BtcSpotQuote|null;spotQuoteLive:boolean}>{
  const metrics=bitcoinMetrics.map((item)=>({...item}));const symbols=["BTC_PRICE_USD_CM","BTC_MVRV","BTC_HASH_RATE","BTC_SUPPLY","BTC_EXCHANGE_SUPPLY","CORE_STABLECOIN_MCAP","M2SL","DFII10","DTWEXBGS"];
  const [{histories},storedSpot,liveTicker]=await Promise.all([getFredHistoriesCached(symbols,"2024-01-01"),getLatestBtcSpot(),new CoinbaseExchangeProvider().fetchBtcUsdTicker().catch(()=>null)]);
  const spot=liveTicker?{price:liveTicker.price,priceDate:liveTicker.time,availableAt:liveTicker.fetchedAt,volume:liveTicker.volume}:storedSpot;
  const spotQuote:BtcSpotQuote|null=liveTicker?{symbol:"BTC-USD",price:liveTicker.price,bid:liveTicker.bid,ask:liveTicker.ask,volume24h:liveTicker.volume,marketTime:liveTicker.time,fetchedAt:liveTicker.fetchedAt,source:"Coinbase Exchange"}:storedSpot?{symbol:"BTC-USD",price:storedSpot.price,bid:null,ask:null,volume24h:storedSpot.volume,marketTime:storedSpot.priceDate,fetchedAt:storedSpot.availableAt,source:"Coinbase Exchange"}:null;
  const price=latest(histories,"BTC_PRICE_USD_CM"),price3m=pct(histories,"BTC_PRICE_USD_CM",90);
  if(spot)update(metrics,"btc",{value:`$${Math.round(spot.price).toLocaleString("en-US")}`,change:`${fmtPct(price3m)} 3M`,trend:(price3m??0)>0?"Improving":"Weakening",...trend(price3m,true),source:"Coinbase",observedAt:spot.priceDate.slice(0,10)});
  const mvrv=latest(histories,"BTC_MVRV"),mvrv3m=mvrv?absoluteChange(mvrv.value,histories.get("BTC_MVRV")?.[90]?.value):null;if(mvrv)update(metrics,"mvrv",{value:mvrv.value.toFixed(2),change:`${mvrv3m!==null&&mvrv3m>=0?"+":""}${mvrv3m?.toFixed(2)??"Unavailable"} 3M`,trend:mvrv.value>2.5?"Elevated":mvrv.value<1?"Depressed":"Balanced",...trend(mvrv3m,false),...source(mvrv)});
  const realized=realizedPriceFromMvrv(price?.value,mvrv?.value);if(price&&realized!==null)update(metrics,"realized",{value:`$${Math.round(realized).toLocaleString("en-US")}`,change:"Derived: Price ÷ MVRV",trend:realized<price.value?"Below market":"Above market",direction:"flat",tone:"neutral",...source(price)});
  const stable=latest(histories,"CORE_STABLECOIN_MCAP"),stable3m=pct(histories,"CORE_STABLECOIN_MCAP",90);if(stable)update(metrics,"stable",{label:"Core Stablecoin Liquidity",value:`$${(stable.value/1e9).toFixed(1)}B`,change:`${fmtPct(stable3m)} 3M`,trend:(stable3m??0)>0?"Expanding":"Contracting",...trend(stable3m,true),context:"USDT + USDC + DAI",...source(stable)});
  const exchange=latest(histories,"BTC_EXCHANGE_SUPPLY"),exchange3m=pct(histories,"BTC_EXCHANGE_SUPPLY",90);if(exchange)update(metrics,"exchange",{value:`${(exchange.value/1e6).toFixed(2)}M BTC`,change:`${fmtPct(exchange3m)} 3M`,trend:(exchange3m??0)<0?"Declining":"Rising",...trend(exchange3m,false),...source(exchange)});
  const hash=latest(histories,"BTC_HASH_RATE"),hash3m=pct(histories,"BTC_HASH_RATE",90);if(hash)update(metrics,"hash",{value:`${(hash.value/1e9).toFixed(2)} ZH/s`,change:`${fmtPct(hash3m)} 3M`,trend:(hash3m??0)>0?"Strengthening":"Weakening",...trend(hash3m,true),...source(hash)});
  const supply=latest(histories,"BTC_SUPPLY"),supply3m=pct(histories,"BTC_SUPPLY",90);if(supply)update(metrics,"supply",{value:`${(supply.value/1e6).toFixed(2)}M BTC`,change:`${fmtPct(supply3m)} 3M`,trend:"Expanding",direction:"up",tone:"neutral",...source(supply)});
  if(price){const history=histories.get("BTC_PRICE_USD_CM")??[];const window=history.slice(0,200);const ma200=window.length===200?movingAverage(window.map((item)=>item.value)):null;update(metrics,"momentum",{value:fmtPct(price3m),change:"90-day price return",trend:(price3m??0)>0?"Positive":"Negative",...trend(price3m,true),...source(price)});if(ma200!==null)update(metrics,"ma200",{value:`$${Math.round(ma200).toLocaleString("en-US")}`,change:`${fmtPct(percentageChange(price.value,ma200))} distance`,trend:price.value>ma200?"Above":"Below",...trend(percentageChange(price.value,ma200),true),...source(price)});}
  for(const id of ["etf","funding","oi","liquidations","ath","lth"]){update(metrics,id,{value:"Unavailable",change:"Reliable provider required",trend:"Unavailable",direction:"flat",tone:"neutral",source:undefined,observedAt:undefined});}
  return {metrics,opportunityScore:calculateLiveScores(histories)["btc-opportunity"]??null,spotQuote,spotQuoteLive:liveTicker!==null};
}
