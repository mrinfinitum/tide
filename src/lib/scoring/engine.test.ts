import { describe, expect, it } from "vitest";
import { calculateCompositeScore, type CompositeScoreDefinition } from "./engine";

const definition: CompositeScoreDefinition = { key:"test",label:"Test",version:1,description:"Test score",minimumCoverage:.75,bands:[{minimum:60,state:"Positive",tone:"positive"},{minimum:40,state:"Neutral",tone:"neutral"},{minimum:0,state:"Negative",tone:"negative"}],factors:[
  {key:"a",indicator:"A",weight:25,center:0,scale:10,positiveDirection:1,explanation:"A helps."},
  {key:"b",indicator:"B",weight:25,center:0,scale:10,positiveDirection:-1,explanation:"Lower B helps."},
]};

describe("explainable score engine",()=>{
  it("bounds normalized factors and explains the total",()=>{const result=calculateCompositeScore(definition,{a:20,b:-20},"2026-08-26T00:00:00Z");expect(result?.score).toBe(100);expect(result?.contributions.reduce((sum,item)=>sum+item.contribution,50)).toBe(result?.score);expect(result?.state).toBe("Positive");});
  it("returns null below minimum coverage",()=>{expect(calculateCompositeScore(definition,{a:5,b:null},"2026-08-26T00:00:00Z")).toBeNull();});
  it("retains missing inputs as zero contributions when coverage passes",()=>{const relaxed={...definition,minimumCoverage:.5};const result=calculateCompositeScore(relaxed,{a:5,b:null},"2026-08-26T00:00:00Z");expect(result?.confidence).toBe(.5);expect(result?.contributions[1].rawValue).toBeNull();expect(result?.contributions[1].contribution).toBe(0);});
  it("reconciles non-integer factor effects to an exact displayed total",()=>{const result=calculateCompositeScore(definition,{a:3.33,b:1.11},"2026-08-26T00:00:00Z");expect(result?.contributions.reduce((sum,item)=>sum+item.contribution,50)).toBe(result?.score);});
  it("rejects definitions with excessive weight",()=>{expect(()=>calculateCompositeScore({...definition,factors:[...definition.factors,{...definition.factors[0],key:"c",weight:1}]},{a:1,b:1,c:1},"2026-08-26T00:00:00Z")).toThrow();});
});
