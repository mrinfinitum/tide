import {describe,expect,it} from "vitest";
import {shareOfM2,stablecoinShareMetric,supplyAtMonthEnd} from "./m2-share";

const supply=[
  {observationDate:"2026-12-25",value:300e9},
  {observationDate:"2026-11-30",value:250e9},
  {observationDate:"2026-11-29",value:249e9},
  {observationDate:"2025-11-30",value:200e9},
];
const m2=[{observationDate:"2026-11-01",value:22_500},{observationDate:"2025-11-01",value:21_000}];

describe("stablecoin share of M2",()=>{
  it("uses the last stored day of M2's month",()=>{
    expect(supplyAtMonthEnd(supply,"2026-11")?.observationDate).toBe("2026-11-30");
    expect(supplyAtMonthEnd(supply,"2026-10")).toBeNull();
  });
  it("divides supply in dollars by M2 in billions",()=>{
    const share=shareOfM2(supply,m2,"2026-11")!;
    expect(share.share).toBeCloseTo(250e9/(22_500e9)*100,10);
    expect(share).toMatchObject({supplyDate:"2026-11-30",m2Date:"2026-11-01"});
  });
  it("compares with the same month a year earlier",()=>{
    const metric=stablecoinShareMetric(supply,m2,new Date("2026-12-26T12:00:00Z"))!;
    expect(metric.value).toBe("1.11%");
    // 1.1111% − 0.9524% = +0.16 pp
    expect(metric.change).toBe("+0.16 pp 1Y");
    expect(metric.trend).toBe("Growing");
    expect(metric.freshness).toBe("fresh");
  });
  it("marks the card stale when stablecoin supply stops updating",()=>{
    const metric=stablecoinShareMetric(supply,m2,new Date("2027-01-05T12:00:00Z"))!;
    expect(metric.freshness).toBe("stale");
    expect(metric.trend).toBe("Stale");
  });
  it("gives nothing when a month is missing",()=>{
    expect(stablecoinShareMetric([{observationDate:"2026-12-25",value:1}],m2,new Date("2026-12-26"))).toBeNull();
    expect(stablecoinShareMetric(undefined,m2,new Date())).toBeNull();
  });
});
