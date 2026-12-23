import {describe,expect,it} from "vitest";
import {buildExposureMetric,EXPOSURE_METRICS} from "./economic-exposure";

const claims=EXPOSURE_METRICS.find((item)=>item.symbol==="ICSA")!;

describe("buildExposureMetric",()=>{
  it("reports unavailable instead of inventing a value",()=>{
    const metric=buildExposureMetric(claims,undefined,new Date("2026-12-22T00:00:00Z"));
    expect(metric.status).toBe("unavailable");
    expect(metric.latest).toBeNull();
    expect(metric.change).toBeNull();
  });

  it("uses the two most recent observations regardless of input order",()=>{
    const metric=buildExposureMetric(claims,[{observationDate:"2026-12-05",value:220000},{observationDate:"2026-12-12",value:231000},{observationDate:"2026-11-28",value:215000}],new Date("2026-12-20T00:00:00Z"));
    expect(metric.latest?.observationDate).toBe("2026-12-12");
    expect(metric.change).toBe(11000);
    expect(metric.stale).toBe(false);
  });

  it("flags stale observations by frequency",()=>{
    const metric=buildExposureMetric(claims,[{observationDate:"2026-11-01",value:220000}],new Date("2026-12-22T00:00:00Z"));
    expect(metric.stale).toBe(true);
    expect(metric.change).toBeNull();
  });
});
