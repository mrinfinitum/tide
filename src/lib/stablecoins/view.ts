// What the Stablecoins page and home widget show, computed from stored observations only. Pure and reproducible:
// the same histories and clock give the same view. Histories are newest first, as the repository returns them.
//   - Changes compare the newest total with the total on or before 7, 30 and 365 days earlier.
//   - Shares divide each covered coin's supply by the covered total on the same date.
//   - Peg watch flags a coin whose newest daily price is outside $1 ± PEG_BAND.
//   - Data is stale once the newest total is more than STALE_HOURS past the end of the day it describes.

import {percentageChange} from "@/lib/scoring/calculations";
import type {SeriesPoint} from "@/lib/data/dashboard/series-metrics";
import {CHAIN_HOLDINGS,CHAIN_ONLY_COINS,STABLECOIN_CHAINS,STABLECOIN_COINS,TOTAL_SUPPLY_SYMBOL,chainSymbol,priceSymbol,supplySymbol} from "@/lib/data/providers/stablecoins";

export const PEG_BAND=0.01;
export const STALE_HOURS=48;
const DAY=86_400_000;

type Histories=ReadonlyMap<string,readonly SeriesPoint[]>;

export interface CoinRow{key:string;name:string;issuer:string;supply:number|null;share:number|null;price:{value:number;date:string;stale:boolean}|null;offPeg:boolean}
export interface ChainRow{key:string;name:string;total:number;holdings:{coin:string;supply:number}[];date:string}
export interface StablecoinView{
  total:{value:number;date:string}|null;
  changes:{days:7|30|365;percent:number|null;absolute:number|null}[];
  /** The covered total over the last year, oldest first. */
  history:{date:string;value:number}[];
  coins:CoinRow[];
  chains:ChainRow[];
  /** USDT and USDC supply the covered chains do not account for (on chains the source does not split out). */
  otherChains:{value:number;date:string}|null;
  peg:{band:number;off:CoinRow[];checked:number;priceDate:string|null};
  stale:boolean;
}

const time=(date:string)=>Date.parse(`${date}T00:00:00Z`);

/** The observation on `date` or the nearest one before it. */
export function onOrBefore(history:readonly SeriesPoint[],date:string):SeriesPoint|null{
  return history.find((point)=>point.observationDate<=date)??null;
}

const shiftDays=(date:string,days:number)=>new Date(time(date)-days*DAY).toISOString().slice(0,10);

/** True when the observation for `date` is more than STALE_HOURS past the end of that day. */
export const isStaleDate=(date:string|null|undefined,now:Date)=>!date||now.getTime()-(time(date)+DAY)>STALE_HOURS*3_600_000;

export function buildStablecoinView(histories:Histories,now:Date):StablecoinView{
  const totals=histories.get(TOTAL_SUPPLY_SYMBOL)??[];
  const newest=totals[0]??null;
  const changes=([7,30,365] as const).map((days)=>{
    const prior=newest?onOrBefore(totals,shiftDays(newest.observationDate,days)):null;
    // A prior point more than a week older than asked for would misstate the window: treat it as missing.
    const usable=prior&&newest&&time(newest.observationDate)-time(prior.observationDate)<=(days+7)*DAY?prior:null;
    return {days,percent:usable?percentageChange(newest!.value,usable.value):null,absolute:usable?newest!.value-usable.value:null};
  });
  const yearAgo=newest?shiftDays(newest.observationDate,365):"";
  const history=totals.filter((point)=>point.observationDate>=yearAgo).map((point)=>({date:point.observationDate,value:point.value})).reverse();

  const coins:CoinRow[]=STABLECOIN_COINS.map((coin)=>{
    const supply=newest?onOrBefore(histories.get(supplySymbol(coin.key))??[],newest.observationDate):null;
    const sameDay=supply&&newest&&supply.observationDate===newest.observationDate?supply.value:null;
    const latestPrice=histories.get(priceSymbol(coin.key))?.[0]??null;
    const priceStale=isStaleDate(latestPrice?.observationDate,now);
    const price=latestPrice?{value:latestPrice.value,date:latestPrice.observationDate,stale:priceStale}:null;
    return {key:coin.key,name:coin.name,issuer:coin.issuer,supply:sameDay,share:sameDay!==null&&newest&&newest.value>0?sameDay/newest.value*100:null,
      price,offPeg:Boolean(price&&!price.stale&&Math.abs(price.value-1)>PEG_BAND)};
  }).sort((a,b)=>(b.supply??-1)-(a.supply??-1));

  const chains:ChainRow[]=STABLECOIN_CHAINS.flatMap((chain)=>{
    const holdings=CHAIN_HOLDINGS.filter((holding)=>holding.chain===chain.key).flatMap(({coin})=>{
      const point=histories.get(chainSymbol(coin,chain.key))?.[0];
      return point&&!isStaleDate(point.observationDate,now)?[{coin,supply:point.value,date:point.observationDate}]:[];
    });
    if(!holdings.length)return [];
    return [{key:chain.key,name:chain.name,total:holdings.reduce((sum,h)=>sum+h.supply,0),holdings:holdings.map(({coin,supply})=>({coin,supply})).sort((a,b)=>b.supply-a.supply),date:holdings.map((h)=>h.date).sort().at(-1)!}];
  }).sort((a,b)=>b.total-a.total);

  // USDT and USDC are split across every chain the source covers; their remainder is supply on chains it does not.
  const split=["USDT","USDC"];
  let otherChains:StablecoinView["otherChains"]=null;
  const splitDate=chains[0]?.date;
  if(splitDate){
    const full=split.map((coin)=>histories.get(supplySymbol(coin))?.find((point)=>point.observationDate===splitDate)?.value);
    const onChains=split.map((coin)=>CHAIN_HOLDINGS.filter((h)=>h.coin===coin).reduce((sum,h)=>sum+(histories.get(chainSymbol(coin,h.chain))?.find((point)=>point.observationDate===splitDate)?.value??Number.NaN),0));
    const remainder=full.every((v)=>v!==undefined)&&onChains.every(Number.isFinite)?(full[0]!+full[1]!)-(onChains[0]+onChains[1]):null;
    otherChains=remainder!==null&&remainder>=0?{value:remainder,date:splitDate}:null;
  }

  const priced=coins.filter((coin)=>coin.price&&!coin.price.stale);
  return {
    total:newest?{value:newest.value,date:newest.observationDate}:null,
    changes,history,coins,chains,otherChains,
    peg:{band:PEG_BAND,off:coins.filter((coin)=>coin.offPeg),checked:priced.length,priceDate:priced.map((coin)=>coin.price!.date).sort().at(-1)??null},
    stale:isStaleDate(newest?.observationDate,now),
  };
}

/** Every stored symbol the view reads. */
export const VIEW_SYMBOLS=[
  TOTAL_SUPPLY_SYMBOL,
  ...STABLECOIN_COINS.flatMap((coin)=>[supplySymbol(coin.key),priceSymbol(coin.key)]),
  ...CHAIN_HOLDINGS.map(({coin,chain})=>chainSymbol(coin,chain)),
];

export const CHAIN_ONLY_KEYS=new Set(CHAIN_ONLY_COINS.map((coin)=>coin.key));

/** $123.4B / $1.23T, for supply in dollars (tokens of a dollar coin). */
export function usdCompact(value:number):string{
  const abs=Math.abs(value),sign=value<0?"−":"";
  if(abs>=1e12)return `${sign}$${(abs/1e12).toFixed(2)}T`;
  if(abs>=1e9)return `${sign}$${(abs/1e9).toFixed(abs>=1e11?0:1)}B`;
  if(abs>=1e6)return `${sign}$${(abs/1e6).toFixed(0)}M`;
  return `${sign}$${Math.round(abs).toLocaleString("en-US")}`;
}
/** Where a price sits in the peg band, $1 ± PEG_BAND: 0 at $0.99 or below, 0.5 at $1, 1 at $1.01 or above. For the
 *  peg gauge; a price outside the band sits at the end it passed. */
export const pegPosition=(price:number)=>Math.min(1,Math.max(0,(price-(1-PEG_BAND))/(2*PEG_BAND)));
/** Each value as a percentage of the largest one, for bars drawn side by side. */
export function shareOfLargest(values:readonly number[]):number[]{
  const max=Math.max(0,...values);
  return values.map((value)=>max>0?Math.max(0,value)/max*100:0);
}
export const signedPercent=(value:number|null,digits=1)=>value===null?"—":`${value>0?"+":value<0?"−":"±"}${Math.abs(value).toFixed(digits)}%`;

/** The last `days` days of the history (oldest first), e.g. the widget's 90-day sparkline. */
export function recentHistory(history:readonly {date:string;value:number}[],days:number):{date:string;value:number}[]{
  const last=history.at(-1);
  if(!last)return [];
  const cutoff=shiftDays(last.date,days);
  return history.filter((point)=>point.date>=cutoff);
}
