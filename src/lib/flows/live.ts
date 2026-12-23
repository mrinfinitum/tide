import type {StoredFredObservation} from "../data/repositories/fred-observations";
import type {CapitalFlowMeaning,FlowDatum,Timeframe} from "../types/domain";
import {absoluteChange,percentageChange} from "../scoring/calculations";
import {calculateDirectionalFlow,markFlowLeader,type CalculatedFlow,type FlowSignalInput} from "./engine";
import {interpretCapitalFlows} from "./interpretation";

type Histories=Map<string,StoredFredObservation[]>;
type ChangeKind="percent"|"percentage-points";
interface Factor {indicator:string;symbol:string;kind:ChangeKind;scale:number;positiveDirection:1|-1;minimumDays?:number;maximumTargetGapDays:number;explanation:string;}
interface Definition {id:string;label:string;minimumCoverage:number;factors:readonly Factor[];}

export const FLOW_SYMBOLS=["SP500","NASDAQCOM","DTWEXBGS","DGS2","DGS10","BAMLH0A0HYM2","MORTGAGE30US","HOUST","PERMIT","BTC_PRICE_USD_CM","BTC_EXCHANGE_SUPPLY","CORE_STABLECOIN_MCAP"] as const;
const timeframeDays:Record<Timeframe,number>={"1D":1,"7D":7,"30D":30,"90D":90};
const sourceNames:Record<string,string>={BTC_PRICE_USD_CM:"Coin Metrics",BTC_EXCHANGE_SUPPLY:"Coin Metrics",CORE_STABLECOIN_MCAP:"Coin Metrics"};
const daily=(indicator:string,symbol:string,kind:ChangeKind,scale:number,positiveDirection:1|-1,explanation:string):Factor=>({indicator,symbol,kind,scale,positiveDirection,maximumTargetGapDays:7,explanation});
const monthly=(indicator:string,symbol:string,kind:ChangeKind,scale:number,positiveDirection:1|-1,explanation:string):Factor=>({indicator,symbol,kind,scale,positiveDirection,minimumDays:30,maximumTargetGapDays:45,explanation});

const definitions:readonly Definition[]=[
  {id:"cash",label:"Cash",minimumCoverage:.5,factors:[
    daily("S&P 500","SP500","percent",5,-1,"Falling equities are treated as a defensive cash-demand proxy."),
    daily("Nasdaq","NASDAQCOM","percent",6,-1,"Falling technology equities are treated as a defensive cash-demand proxy."),
    daily("Bitcoin","BTC_PRICE_USD_CM","percent",15,-1,"Falling Bitcoin is treated as a defensive cash-demand proxy."),
    daily("Broad U.S. dollar","DTWEXBGS","percent",3,1,"A strengthening dollar supports the defensive cash proxy."),
  ]},
  {id:"treasuries",label:"Treasuries",minimumCoverage:.5,factors:[
    daily("2Y Treasury yield","DGS2","percentage-points",.5,-1,"Falling two-year yields are treated as a Treasury-demand proxy."),
    daily("10Y Treasury yield","DGS10","percentage-points",.5,-1,"Falling ten-year yields are treated as a Treasury-demand proxy."),
  ]},
  {id:"credit",label:"Corporate bonds",minimumCoverage:.5,factors:[
    daily("High-yield spread","BAMLH0A0HYM2","percentage-points",.75,-1,"Tighter high-yield spreads support the corporate-credit demand proxy."),
    daily("10Y Treasury yield","DGS10","percentage-points",.5,-1,"Falling benchmark yields support bond prices."),
  ]},
  {id:"equities",label:"U.S. equities",minimumCoverage:.5,factors:[
    daily("S&P 500","SP500","percent",5,1,"Positive S&P 500 performance supports the equity-demand proxy."),
    daily("Nasdaq","NASDAQCOM","percent",6,1,"Positive Nasdaq performance supports the equity-demand proxy."),
  ]},
  {id:"smallcaps",label:"Small caps",minimumCoverage:1,factors:[]},
  {id:"tech",label:"Technology",minimumCoverage:1,factors:[
    daily("Nasdaq","NASDAQCOM","percent",6,1,"Positive Nasdaq performance supports the technology-demand proxy."),
  ]},
  {id:"realestate",label:"Real estate",minimumCoverage:.66,factors:[
    monthly("30Y mortgage rate","MORTGAGE30US","percentage-points",.5,-1,"Falling mortgage rates improve real-estate financing demand."),
    monthly("Housing starts","HOUST","percent",10,1,"Rising housing starts support real-estate activity."),
    monthly("Building permits","PERMIT","percent",10,1,"Rising building permits support forward real-estate activity."),
  ]},
  {id:"gold",label:"Gold",minimumCoverage:1,factors:[]},
  {id:"bitcoin",label:"Bitcoin",minimumCoverage:.66,factors:[
    daily("Bitcoin price","BTC_PRICE_USD_CM","percent",15,1,"Positive Bitcoin performance supports the demand proxy."),
    daily("Exchange-held BTC","BTC_EXCHANGE_SUPPLY","percent",5,-1,"Declining exchange-held supply supports the Bitcoin accumulation proxy."),
    daily("Core stablecoins","CORE_STABLECOIN_MCAP","percent",10,1,"Expanding stablecoin value supports crypto-native liquidity."),
  ]},
  {id:"crypto",label:"Crypto ex-BTC",minimumCoverage:1,factors:[]},
  {id:"stablecoins",label:"Stablecoins",minimumCoverage:1,factors:[
    daily("Core stablecoin market value","CORE_STABLECOIN_MCAP","percent",10,1,"Growth in USDT, USDC, and DAI market value indicates stablecoin expansion."),
  ]},
] as const;

function comparison(history:StoredFredObservation[]|undefined,days:number,maximumGapDays:number){
  const current=history?.[0];if(!current)return null;
  const target=new Date(`${current.observationDate}T00:00:00Z`);target.setUTCDate(target.getUTCDate()-days);
  const prior=history?.find((item)=>new Date(`${item.observationDate}T00:00:00Z`)<=target);if(!prior)return null;
  const gap=(target.getTime()-new Date(`${prior.observationDate}T00:00:00Z`).getTime())/86_400_000;
  return gap<=maximumGapDays?{current,prior}:null;
}

function input(histories:Histories,factor:Factor,days:number):FlowSignalInput {
  const pair=days<(factor.minimumDays??0)?null:comparison(histories.get(factor.symbol),days,factor.maximumTargetGapDays);
  const change=pair?(factor.kind==="percent"?percentageChange(pair.current.value,pair.prior.value):absoluteChange(pair.current.value,pair.prior.value)):null;
  const formattedChange=change===null?"Unavailable":factor.kind==="percent"?`${change>=0?"+":""}${change.toFixed(1)}%`:`${change>=0?"+":""}${Math.round(change*100)} bp`;
  return{indicator:factor.indicator,change,formattedChange,scale:factor.scale,positiveDirection:factor.positiveDirection,source:sourceNames[factor.symbol]??"FRED",observedAt:pair?.current.observationDate??"Unavailable",explanation:factor.explanation};
}

function calculateTimeframe(histories:Histories,timeframe:Timeframe){
  const days=timeframeDays[timeframe];
  const calculated=definitions.map((definition)=>calculateDirectionalFlow(definition,definition.factors.map((factor)=>input(histories,factor,days)),timeframe));
  return{calculated,detailed:markFlowLeader(calculated)};
}

function summary(calculated:readonly CalculatedFlow[]):FlowDatum[]{
  const ids=["cash","treasuries","equities","realestate","gold","bitcoin"];
  const labels:Record<string,string>={treasuries:"Bonds",equities:"Stocks",bitcoin:"Crypto"};
  return markFlowLeader(calculated.filter((item)=>ids.includes(item.flow.id)).map((item)=>({...item,flow:{...item.flow,id:item.flow.id==="treasuries"?"bonds":item.flow.id==="equities"?"stocks":item.flow.id==="bitcoin"?"crypto":item.flow.id,label:labels[item.flow.id]??item.flow.label}})));
}

export function calculateCapitalFlowDatasets(histories:Histories){
  const detailed={} as Record<Timeframe,FlowDatum[]>;
  const today={} as Record<Timeframe,FlowDatum[]>;
  const meanings={} as Record<Timeframe,CapitalFlowMeaning>;
  for(const timeframe of Object.keys(timeframeDays) as Timeframe[]){
    const result=calculateTimeframe(histories,timeframe);
    detailed[timeframe]=result.detailed;
    today[timeframe]=summary(result.calculated);
    meanings[timeframe]=interpretCapitalFlows(today[timeframe],timeframe);
  }
  return{detailed,today,meanings};
}
