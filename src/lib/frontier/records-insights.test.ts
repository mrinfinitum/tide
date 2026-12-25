import {describe,expect,it} from "vitest";
import {latestRecords} from "./records";
import {countTags,evidenceTotals,harmGrid,tierBreakdown} from "./records-insights";

const items=latestRecords();

describe("records insights",()=>{
  it("counts each record once per tag, most common first",()=>{
    const domains=countTags(items,"domains");
    expect(domains.reduce((sum,row)=>sum+row.count,0)).toBe(items.reduce((sum,item)=>sum+new Set(item.record.taxonomy.domains).size,0));
    for(let i=1;i<domains.length;i++)expect(domains[i-1].count).toBeGreaterThanOrEqual(domains[i].count);
  });
  it("splits tiers into verified and scenario records that add up to the whole set",()=>{
    const tiers=tierBreakdown(items);
    expect(tiers.reduce((sum,row)=>sum+row.verified+row.scenario,0)).toBe(items.length);
    expect(tiers.map((row)=>row.tier)).toEqual([...tiers.map((row)=>row.tier)].sort());
  });
  it("totals the sources and their hashes",()=>{
    const totals=evidenceTotals(items);
    expect(totals.sources).toBe(items.reduce((sum,item)=>sum+item.record.evidence.length,0));
    expect(totals.hashed).toBeLessThanOrEqual(totals.sources);
  });
  it("lists verified records before scenarios in the harm grid",()=>{
    const grid=harmGrid(items);
    expect(grid).toHaveLength(items.length);
    const firstScenario=grid.findIndex((row)=>row.scenario);
    expect(grid.slice(firstScenario).every((row)=>row.scenario)).toBe(true);
  });
});
