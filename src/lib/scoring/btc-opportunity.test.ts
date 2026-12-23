import {describe,expect,it} from "vitest";
import {SCORE_DEFINITIONS} from "./definitions";
import {calculateCompositeScore} from "./engine";

const supportive={m2_yoy:20,real_yield_level:-1,real_yield_3m:-2,dollar_3m:-10,stablecoin_3m:20,btc_momentum_3m:80,mvrv:.5};
const adverse={m2_yoy:-10,real_yield_level:5,real_yield_3m:2,dollar_3m:10,stablecoin_3m:-20,btc_momentum_3m:-80,mvrv:5};

describe("BTC Opportunity Score",()=>{
  it("uses the published analytical classification bands",()=>{expect(calculateCompositeScore(SCORE_DEFINITIONS["btc-opportunity"],supportive,"2026-08-27T00:00:00Z")?.state).toBe("Strong Accumulation");expect(calculateCompositeScore(SCORE_DEFINITIONS["btc-opportunity"],adverse,"2026-08-27T00:00:00Z")?.state).toBe("High Risk");});
  it("retains an explainable contribution total",()=>{const result=calculateCompositeScore(SCORE_DEFINITIONS["btc-opportunity"],supportive,"2026-08-27T00:00:00Z");expect(result?.contributions.reduce((total,item)=>total+item.contribution,50)).toBe(result?.score);expect(result?.confidence).toBe(1);});
  it("refuses to score when verified inputs fall below minimum coverage",()=>{expect(calculateCompositeScore(SCORE_DEFINITIONS["btc-opportunity"],{...supportive,m2_yoy:null,real_yield_level:null,real_yield_3m:null},"2026-08-27T00:00:00Z")).toBeNull();});
});
