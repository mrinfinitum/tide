import {describe,expect,it} from "vitest";
import type {StoredFredObservation} from "@/lib/data/repositories/fred-observations";
import {calculateCapitalFlowDatasets} from "./live";

const history=(symbol:string,current:number,prior:number,currentDate="2026-08-26",priorDate="2026-07-27"):StoredFredObservation[]=>[
  {symbol,value:current,observationDate:currentDate,availableAt:`${currentDate}T22:00:00Z`,sourceTimestamp:null,revisionNumber:0},
  {symbol,value:prior,observationDate:priorDate,availableAt:`${priorDate}T22:00:00Z`,sourceTimestamp:null,revisionNumber:0},
];

describe("live capital-flow datasets",()=>{
  it("never invents unavailable asset-class directions",()=>{const result=calculateCapitalFlowDatasets(new Map()).detailed["30D"];for(const id of ["gold","smallcaps","crypto"]){const flow=result.find((item)=>item.id===id);expect(flow?.momentum).toBe("Unavailable");expect(flow?.confidence).toBe(0);}});
  it("keeps monthly real-estate proxies out of short timeframes",()=>{const histories=new Map<string,StoredFredObservation[]>([["MORTGAGE30US",history("MORTGAGE30US",6,6.5)],["HOUST",history("HOUST",1300,1200)],["PERMIT",history("PERMIT",1400,1300)]]);const result=calculateCapitalFlowDatasets(histories).detailed;expect(result["7D"].find((item)=>item.id==="realestate")?.isLive).toBe(false);expect(result["30D"].find((item)=>item.id==="realestate")?.isLive).toBe(true);});
  it("uses declining exchange supply as positive Bitcoin accumulation evidence",()=>{const histories=new Map<string,StoredFredObservation[]>([["BTC_PRICE_USD_CM",history("BTC_PRICE_USD_CM",110,100)],["BTC_EXCHANGE_SUPPLY",history("BTC_EXCHANGE_SUPPLY",95,100)],["CORE_STABLECOIN_MCAP",history("CORE_STABLECOIN_MCAP",105,100)]]);const bitcoin=calculateCapitalFlowDatasets(histories).detailed["30D"].find((item)=>item.id==="bitcoin");expect(bitcoin?.direction).toBe("up");expect(bitcoin?.supportingIndicators?.find((item)=>item.indicator==="Exchange-held BTC")?.direction).toBe("up");});
});
