import {describe,expect,it} from "vitest";
import type {MetricDatum} from "@/lib/types/domain";
import {economyBalance,gridColumns,pillarAnchor,pillarBalance} from "./balance";

const m=(id:string,tone:MetricDatum["tone"],freshness:MetricDatum["freshness"]="fresh"):MetricDatum=>({id,label:id,value:"1",trend:"",direction:"flat",tone,freshness});

describe("pillarBalance",()=>{
  it("counts each pillar's indicators by the tone they carry, with stale ones apart, and skips empty pillars",()=>{
    const out=pillarBalance([
      ["Inflation",[m("a","positive"),m("b","negative"),m("c","negative"),m("d","neutral"),m("e","negative","stale")]],
      ["Housing",[]],
      ["Money and liquidity",[m("f","positive")]],
    ]);
    expect(out).toEqual([
      {group:"Inflation",anchor:"pillar-inflation",improving:1,weakening:2,steady:1,stale:1,total:5},
      {group:"Money and liquidity",anchor:"pillar-money-and-liquidity",improving:1,weakening:0,steady:0,stale:0,total:1},
    ]);
  });
  it("makes anchors from any pillar name",()=>{
    expect(pillarAnchor("AI in the economy")).toBe("pillar-ai-in-the-economy");
    expect(pillarAnchor(" Rates & credit ")).toBe("pillar-rates-credit");
  });
});

describe("gridColumns",()=>{
  it("never leaves one card alone on a row",()=>{
    // Up to 12 cards (pillars hold at most 8); 13 leaves one alone in both 3 and 4 columns.
    for(let n=2;n<=12;n++){const c=gridColumns(n);expect(n%c===1).toBe(false);}
    expect([4,5,6,7,8,9].map(gridColumns)).toEqual([4,3,3,4,4,3]);
  });
});

describe("economyBalance",()=>{
  it("adds every pillar's counts, so the ring and the pillar rows agree",()=>{
    const pillars=pillarBalance([["A",[m("a","positive"),m("b","negative")]],["B",[m("c","negative"),m("d","neutral"),m("e","neutral","stale")]]]);
    expect(economyBalance(pillars)).toEqual({improving:1,weakening:2,steady:1,stale:1,total:5});
    expect(economyBalance([])).toEqual({improving:0,weakening:0,steady:0,stale:0,total:0});
  });
});
