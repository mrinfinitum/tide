import type {StoredFredObservation} from "../data/repositories/fred-observations";
import type {MetricDatum} from "../types/domain";
import {absoluteChange,percentageChange} from "../scoring/calculations";

export const INTERNATIONAL_LIQUIDITY_SYMBOLS=["EA19MABMM301GYSAM","ECBASSETSW","JPNMABMM301GYSAM","JPNASSETS"] as const;

type Histories=Map<string,StoredFredObservation[]>;
type Frequency="weekly"|"monthly";

const format=(value:number,digits=1)=>Number(value.toFixed(digits)).toString();
const ageInDays=(date:string,asOf:Date)=>Math.floor((asOf.getTime()-new Date(`${date}T00:00:00Z`).getTime())/86_400_000);
const isStale=(observation:StoredFredObservation|undefined,frequency:Frequency,asOf:Date)=>!observation||ageInDays(observation.observationDate,asOf)>(frequency==="weekly"?21:100);
const source=(name:string,observation:StoredFredObservation)=>({source:name,observedAt:observation.observationDate});

function unavailable(id:string,label:string,context:string):MetricDatum{
  return{id,label,value:"—",trend:"Unavailable",direction:"flat",tone:"neutral",freshness:"unavailable",context};
}

function moneyGrowth(id:string,label:string,history:StoredFredObservation[]|undefined,sourceName:string,asOf:Date):MetricDatum{
  const current=history?.[0];
  if(!current)return unavailable(id,label,"No verified observation has been ingested.");
  const threeMonthChange=absoluteChange(current.value,history?.[3]?.value);
  const stale=isStale(current,"monthly",asOf);
  const direction=threeMonthChange===null||Math.abs(threeMonthChange)<.1?"flat":threeMonthChange>0?"up":"down";
  const trend=stale?"Stale":current.value<0?"Contracting":direction==="up"?"Accelerating":direction==="down"?"Cooling":"Expanding";
  const tone=stale?"neutral":current.value<0||direction==="down"?"negative":direction==="up"?"positive":"neutral";
  return{id,label,value:`${format(current.value,2)}%`,change:threeMonthChange===null?"3M change unavailable":`${threeMonthChange>=0?"+":""}${format(threeMonthChange,2)} pp in 3M`,trend,direction:stale?"flat":direction,tone,freshness:stale?"stale":"fresh",context:stale?"The source has not published a sufficiently recent observation for TIDE's freshness rule.":"Year-over-year broad-money growth.",...source(sourceName,current)};
}

function centralBankAssets(id:string,label:string,history:StoredFredObservation[]|undefined,sourceName:string,frequency:Frequency,formatValue:(value:number)=>string,asOf:Date):MetricDatum{
  const current=history?.[0];
  if(!current)return unavailable(id,label,"No verified observation has been ingested.");
  const offset=frequency==="weekly"?13:3;
  const change=percentageChange(current.value,history?.[offset]?.value);
  const stale=isStale(current,frequency,asOf);
  const direction=change===null||Math.abs(change)<.2?"flat":change>0?"up":"down";
  const trend=stale?"Stale":direction==="up"?"Expanding":direction==="down"?"Contracting":"Stable";
  return{id,label,value:formatValue(current.value),change:change===null?"3M change unavailable":`${change>=0?"+":""}${format(change,1)}% in 3M`,trend,direction:stale?"flat":direction,tone:stale?"neutral":direction==="up"?"positive":direction==="down"?"negative":"neutral",freshness:stale?"stale":"fresh",context:stale?"The latest observation is outside TIDE's freshness window.":"Central-bank balance-sheet direction, measured in local currency.",...source(sourceName,current)};
}

export function calculateInternationalLiquidityMetrics(histories:Histories,asOf=new Date()):MetricDatum[]{
  return[
    moneyGrowth("euro-m3","Euro Area M3 Growth",histories.get("EA19MABMM301GYSAM"),"FRED · OECD",asOf),
    centralBankAssets("ecb-assets","ECB Total Assets",histories.get("ECBASSETSW"),"FRED · ECB","weekly",(value)=>`€${format(value/1_000_000,2)}T`,asOf),
    moneyGrowth("japan-m3","Japan M3 Growth",histories.get("JPNMABMM301GYSAM"),"FRED · OECD",asOf),
    centralBankAssets("boj-assets","BOJ Total Assets",histories.get("JPNASSETS"),"FRED · BOJ","monthly",(value)=>`¥${format(value/10_000,1)}T`,asOf),
    unavailable("china-m2","China M2 Growth","Direct PBOC source adapter required; TIDE will not substitute stale FRED history."),
  ];
}
