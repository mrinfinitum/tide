import {describe,expect,it} from "vitest";
import {diffRecords} from "./diff";
import {facet,filterRecords,getRecord,latestRecords,parseRecordFilters} from "./records";

describe("records index",()=>{
  it("lists verified records before scenarios, newest first",()=>{
    const ids=latestRecords().map((item)=>item.record.id);
    expect(ids.slice(0,2)).toEqual(["REC-2026-0002","REC-2026-0001"]);
    expect(ids.at(-1)?.startsWith("REC-2045")).toBe(true);
  });
  it("filters by era, tier and free text",()=>{
    const all=latestRecords();
    expect(filterRecords(all,{era:"era:2045-horizon"}).every((item)=>item.record.status==="scenario-2045")).toBe(true);
    expect(filterRecords(all,{tier:"T2-cascade",era:"era:2024-2026-frontier"}).map((item)=>item.record.id).sort()).toEqual(["REC-2025-0004","REC-2025-0011","REC-2025-0012","REC-2025-0013","REC-2026-0002"]);
    expect(filterRecords(all,{q:"replit database"}).map((item)=>item.record.id)).toEqual(["REC-2025-0001"]);
  });
  it("ignores oversized or repeated query values",()=>{
    expect(parseRecordFilters({q:"x".repeat(81),mode:["a","b"]})).toMatchObject({q:undefined,mode:"a"});
  });
  it("counts facet values present in the data",()=>{
    const statuses=facet(latestRecords(),"status");
    expect(statuses.find((entry)=>entry.value==="verified")?.count).toBe(36);
    expect(statuses.find((entry)=>entry.value==="scenario-2045")?.count).toBe(5);
  });
  it("carries content digests for every version",()=>{
    const item=getRecord("REC-2025-0001")!;
    expect(item.digests.path).toBe("data/records/REC-2025-0001.v1.json");
    expect(item.digests.ni_uri.startsWith("ni:///sha-256;")).toBe(true);
    expect(item.digests.cid.startsWith("bafkrei")).toBe(true);
  });
});

describe("revision diffs",()=>{
  it("reports changed leaf fields and ignores revision bookkeeping",()=>{
    const before={title:"A",harms:{economic:"limited"},revisions:{version:1}};
    const after={title:"A",harms:{economic:"material"},revisions:{version:2}};
    expect(diffRecords(before,after)).toEqual([{path:"harms.economic",before:"limited",after:"material"}]);
  });
});

describe("recordsByMonth", () => {
  it("counts verified records per month over whole years and keeps empty months", async () => {
    const {recordsByMonth, latestRecords, filterRecords} = await import("./records");
    const verified = filterRecords(latestRecords(), {status: "verified"});
    const months = recordsByMonth(verified, 2024, 2026);
    expect(months).toHaveLength(36);
    expect(months[0].month).toBe("2024-01");
    expect(months.at(-1)?.month).toBe("2026-12");
    const inRange = verified.filter((item) => /^202[456]-/.test(item.record.occurred_at)).length;
    expect(months.reduce((sum, m) => sum + m.count, 0)).toBe(inRange);
    expect(() => recordsByMonth(verified, 2026, 2025)).toThrow();
  });
});
