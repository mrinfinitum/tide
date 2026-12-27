import {describe,expect,it} from "vitest";
import {gridUse} from "./grid";

const months=(values:number[],from="2026-11-01")=>values.map((value,i)=>{const d=new Date(`${from}T00:00:00Z`);d.setUTCMonth(d.getUTCMonth()-i);return {observationDate:d.toISOString().slice(0,10),value};});

describe("grid use",()=>{
  it("reads the newest month, its change on a year ago and the twelve-month range",()=>{
    const history=months([66.2,68.0,71.1,68.7,68.4,67.7,67.9,69.0,69.4,69.9,70.0,71.2,69.3]);
    const use=gridUse(history,new Date("2026-12-27T00:00:00Z"))!;
    expect(use.percent).toBe(66.2);
    expect(use.observedAt).toBe("2026-11-01");
    expect(use.yearChange).toBeCloseTo(66.2-69.3,10);
    expect(use.high).toEqual({observationDate:"2025-12-01",value:71.2});
    expect(use.low.value).toBe(66.2);
    expect(use.headroom).toBeCloseTo(33.8,10);
    expect(use.stale).toBe(false);
  });
  it("gives no year change without the year-ago month, and marks an old reading stale",()=>{
    const use=gridUse(months([66.2,68.0]),new Date("2027-06-01T00:00:00Z"))!;
    expect(use.yearChange).toBeNull();
    expect(use.stale).toBe(true);
  });
  it("returns null with no history",()=>{
    expect(gridUse(undefined,new Date())).toBeNull();
    expect(gridUse([],new Date())).toBeNull();
  });
});
