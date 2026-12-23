import {describe,expect,it} from "vitest";
import type {StoredFredObservation} from "../data/repositories/fred-observations";
import {calculateInternationalLiquidityMetrics} from "./international";

const history=(symbol:string,current:number,prior:number,currentDate="2026-07-01"):StoredFredObservation[]=>[
  {symbol,observationDate:currentDate,availableAt:`${currentDate}T00:00:00Z`,sourceTimestamp:null,value:current,revisionNumber:0},
  {symbol,observationDate:"2026-06-01",availableAt:"2026-06-01T00:00:00Z",sourceTimestamp:null,value:prior,revisionNumber:0},
  {symbol,observationDate:"2026-05-01",availableAt:"2026-05-01T00:00:00Z",sourceTimestamp:null,value:prior,revisionNumber:0},
  {symbol,observationDate:"2026-04-01",availableAt:"2026-04-01T00:00:00Z",sourceTimestamp:null,value:prior,revisionNumber:0},
];

describe("international liquidity metrics",()=>{
  it("interprets accelerating broad-money growth",()=>{const metrics=calculateInternationalLiquidityMetrics(new Map([["JPNMABMM301GYSAM",history("JPNMABMM301GYSAM",2.1,1.4)]]),new Date("2026-08-01T00:00:00Z"));const japan=metrics.find((item)=>item.id==="japan-m3");expect(japan?.trend).toBe("Accelerating");expect(japan?.tone).toBe("positive");expect(japan?.change).toContain("+0.7 pp");});
  it("marks old observations stale instead of presenting them as current",()=>{const metrics=calculateInternationalLiquidityMetrics(new Map([["EA19MABMM301GYSAM",history("EA19MABMM301GYSAM",2.8,3.1,"2025-12-01")]]),new Date("2026-08-27T00:00:00Z"));const euro=metrics.find((item)=>item.id==="euro-m3");expect(euro?.freshness).toBe("stale");expect(euro?.trend).toBe("Stale");expect(euro?.tone).toBe("neutral");});
  it("keeps China unavailable until a current provider is connected",()=>{const china=calculateInternationalLiquidityMetrics(new Map(),new Date("2026-08-27T00:00:00Z")).find((item)=>item.id==="china-m2");expect(china?.freshness).toBe("unavailable");expect(china?.context).toContain("will not substitute stale");});
  it("formats BOJ assets from hundred-million yen into trillions of yen",()=>{const metrics=calculateInternationalLiquidityMetrics(new Map([["JPNASSETS",history("JPNASSETS",6_442_957,6_600_000)]]),new Date("2026-08-01T00:00:00Z"));expect(metrics.find((item)=>item.id==="boj-assets")?.value).toBe("¥644.3T");});
});
