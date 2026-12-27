import {describe,expect,it} from "vitest";
import {latestRecords} from "./records";
import type {CompiledRecord} from "@/lib/schema";
import {countTags,evidenceTotals,groupByYear,harmGrid,recordTimeline,tierBreakdown,timelineX} from "./records-insights";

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

describe("recordTimeline",()=>{
  const fake=(id:string,occurred_at:string,status="verified",severity_tier="T1-incident")=>({record:{id,title:id,status,occurred_at,taxonomy:{severity_tier}}}) as unknown as CompiledRecord;
  it("places records by date across the range and leaves scenarios and out-of-range records out",()=>{
    const marks=recordTimeline([fake("a","2025-01-01"),fake("b","2026-12"),fake("s","2045","scenario-2045"),fake("old","2023-05")],2025,2026);
    expect(marks.map((m)=>m.id)).toEqual(["a","b"]);
    expect(marks[0].x).toBe(0);
    expect(marks[1].x).toBeCloseTo((1+11.5/12)/2,3);
  });
  it("nudges records that fall too close together, without passing the end",()=>{
    const marks=recordTimeline([fake("a","2026-12-30"),fake("b","2026-12-31"),fake("c","2026-12-31")],2025,2026,.05);
    expect(marks.at(-1)!.x).toBeLessThanOrEqual(1);
    for(let i=1;i<marks.length;i++)expect(marks[i].x-marks[i-1].x).toBeGreaterThanOrEqual(.0499);
  });
  it("covers every verified record in the published set",()=>{
    const verified=items.filter((item)=>item.record.status!=="scenario-2045");
    expect(recordTimeline(items,2016,2026,.01,{year:2024,share:.35})).toHaveLength(verified.length);
  });
  it("draws the years before a split narrower, meeting at the split",()=>{
    const split={year:2024,share:.35};
    expect(timelineX(2016,2016,2026,split)).toBe(0);
    expect(timelineX(2024,2016,2026,split)).toBeCloseTo(.35,6);
    expect(timelineX(2027,2016,2026,split)).toBeCloseTo(1,6);
    expect(timelineX(2020,2016,2026,split)).toBeCloseTo(.175,6);
    expect(timelineX(2025.5,2016,2026,split)).toBeCloseTo(.35+.65*1.5/3,6);
    expect(timelineX(2025,2025,2026)).toBe(0);
  });
});

describe("groupByYear",()=>{
  it("puts the newest year first and scenarios last, keeping every record",()=>{
    const groups=groupByYear(items);
    expect(groups.reduce((sum,group)=>sum+group.items.length,0)).toBe(items.length);
    expect(groups.at(-1)!.scenario).toBe(true);
    const years=groups.filter((group)=>!group.scenario).map((group)=>group.key);
    expect(years).toEqual([...years].sort().reverse());
  });
});
