import {describe,expect,it} from "vitest";
import type {AiCapitalProject,EnergyInfrastructureProject} from "../types/ai-capital";
import {interpretAiCapital} from "./ai-capital-insights";

const project=(id:string,stage:AiCapitalProject["stage"]):AiCapitalProject=>({id,name:id,players:[],location:"Test",stage,spendAmount:"Unavailable",spendContext:"Unavailable",capacityLabel:"Unavailable",summary:"Test",milestone:"Test",spendAreas:[],source:{name:"Test",url:"https://example.com",publishedAt:"2026-01-01",checkedAt:"2026-01-02"}});
const energy=(id:string,stage:EnergyInfrastructureProject["stage"]):EnergyInfrastructureProject=>({id,name:id,aiBuyer:"Test",partners:[],location:"Test",stage,capacityLabel:"Unavailable",spendLabel:"Unavailable",targetDate:"Unavailable",energyType:"Test",summary:"Test",milestone:"Test",source:{name:"Test",url:"https://example.com",publishedAt:"2026-01-01",checkedAt:"2026-01-02"}});

describe("AI capital interpretation",()=>{
  it("classifies broad construction with operating capacity as accelerating",()=>{const result=interpretAiCapital([project("a","construction"),project("b","construction"),project("c","partial-online")],[energy("e","agreements")]);expect(result.state).toBe("BUILDOUT ACCELERATING");expect(result.underway).toBe(3);expect(result.energyCommitted).toBe(1);});
  it("does not count announcements as construction",()=>{const result=interpretAiCapital([project("a","announced"),project("b","agreements")],[]);expect(result.state).toBe("PLANS FORMING");expect(result.underway).toBe(0);});
  it("keeps crypto interpretation conditional",()=>{const result=interpretAiCapital([project("a","construction")],[energy("e","agreements")]);expect(result.crypto).toContain("not the same as crypto liquidity");expect(result.crypto).toContain("depends on liquidity");});
  it("distinguishes energy agreements from construction",()=>{const result=interpretAiCapital([],[energy("a","agreements"),energy("b","construction")]);expect(result.energyCommitted).toBe(2);expect(result.energyUnderway).toBe(1);expect(result.energyState).toBe("POWER BUILDOUT UNDERWAY");});
});
