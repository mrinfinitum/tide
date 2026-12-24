import {describe,expect,it} from "vitest";
import {dueTime,formatDay,trendFreshness,type TrendCadence} from "./trend-freshness";

const source=(retrieved_at:string,publisher="METR")=>({title:"t",publisher,uri:"https://example.org",published:"2026-11",retrieved_at,content_hash:"0".repeat(64)});
const rolling:TrendCadence={kind:"rolling",days:90,note:"Checked each quarter."};
const spring:TrendCadence={kind:"annual",month:4,graceDays:45,note:"Published each spring."};
const ms=(iso:string)=>Date.parse(iso);

describe("trend freshness",()=>{
  it("adds the rolling window to the retrieval time",()=>{
    expect(new Date(dueTime(rolling,ms("2026-12-24T06:00:00Z"))).toISOString()).toBe("2027-03-24T06:00:00.000Z");
  });
  it("waits for the next annual release after retrieval, plus grace",()=>{
    expect(new Date(dueTime(spring,ms("2026-12-24T00:00:00Z"))).toISOString().slice(0,10)).toBe("2027-05-16");
    // Retrieved after this year's release: it is the following year's release that falls due.
    expect(new Date(dueTime(spring,ms("2026-06-01T00:00:00Z"))).toISOString().slice(0,10)).toBe("2027-05-16");
    // Retrieved before this year's release plus grace: this year's is due.
    expect(new Date(dueTime(spring,ms("2026-02-01T00:00:00Z"))).toISOString().slice(0,10)).toBe("2026-05-16");
  });
  it("is current until the due time, then stale with days overdue",()=>{
    const series={cadence:rolling,sources:[source("2026-12-24T06:00:00Z")]};
    const current=trendFreshness(series,ms("2027-03-24T05:59:59Z"));
    expect(current.status).toBe("current");
    expect(current.daysOverdue).toBe(0);
    expect(current.label).toBe("Data as of 24 Dec 2026");
    expect(current.detail).toBe("Next check due 24 Mar 2027. Checked each quarter.");
    const stale=trendFreshness(series,ms("2027-04-03T06:00:00Z"));
    expect(stale.status).toBe("stale");
    expect(stale.daysOverdue).toBe(10);
    expect(stale.dueAt).toBe("2027-03-24");
    expect(stale.detail).toMatch(/^A check was due 24 Mar 2027\. METR has likely published newer figures/);
  });
  it("dates a series by its oldest retrieval",()=>{
    const series={cadence:rolling,sources:[source("2026-12-24T00:00:00Z"),source("2026-10-01T00:00:00Z")]};
    expect(trendFreshness(series,ms("2026-12-25T00:00:00Z")).retrievedAt).toBe("2026-10-01T00:00:00.000Z");
    expect(trendFreshness(series,ms("2026-12-31T00:00:00Z")).status).toBe("stale");
  });
  it("names the publisher of the newest source as the one to check",()=>{
    const series={cadence:spring,sources:[{...source("2026-12-24T00:00:00Z","Imperva"),published:"2023-05"},{...source("2026-12-24T00:00:00Z","Thales"),published:"2026-04"}]};
    expect(trendFreshness(series,ms("2027-06-01T00:00:00Z")).detail).toContain("Thales has likely published");
  });
  it("refuses data it cannot date",()=>{
    expect(()=>trendFreshness({cadence:rolling,sources:[]},0)).toThrow();
    expect(()=>trendFreshness({cadence:rolling,sources:[source("not a date")]},0)).toThrow();
    expect(()=>dueTime({kind:"annual",month:13,graceDays:0,note:""},0)).toThrow();
    expect(()=>dueTime({kind:"rolling",days:0,note:""},0)).toThrow();
  });
  it("formats days in UTC",()=>{
    expect(formatDay(ms("2027-01-01T00:30:00Z"))).toBe("1 Jan 2027");
  });
});
