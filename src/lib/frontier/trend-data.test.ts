import {describe,expect,it} from "vitest";
import {buildTrendChart,fitSeries} from "./trend-chart";
import {TREND_SERIES,timelineCrossings} from "./trend-data";
import {trendFreshness} from "./trend-freshness";
import {decimalYear} from "./trends";

describe("trend data",()=>{
  it("keeps every source's URL, retrieval time and hash",()=>{
    for(const series of TREND_SERIES)for(const source of series.sources){
      expect(source.uri.startsWith("https://"),source.uri).toBe(true);
      expect(source.content_hash).toMatch(/^[0-9a-f]{64}$/);
      expect(Number.isNaN(Date.parse(source.retrieved_at))).toBe(false);
    }
  });
  it("ties every observation to a source, in date order, inside the chart's range",()=>{
    for(const series of TREND_SERIES){
      let previous=-Infinity;
      for(const o of series.observations){
        expect(series.sources[o.source],`${series.key} ${o.label}`).toBeDefined();
        expect(o.value).toBeGreaterThan(series.floor);
        expect(o.value).toBeLessThan(series.ceiling);
        const year=decimalYear(o.date);
        expect(year).toBeGreaterThanOrEqual(previous);
        previous=year;
      }
    }
  });
  it("states why any observation is left out of a fit",()=>{
    for(const series of TREND_SERIES)for(const o of series.observations)if(o.excluded!==undefined)expect(o.excluded.length).toBeGreaterThan(20);
  });
  it("fits every series well enough to extrapolate",()=>{
    for(const series of TREND_SERIES)expect(fitSeries(series).r2,series.key).toBeGreaterThan(0.9);
  });
  it("matches the rates the sources themselves report",()=>{
    // METR: about 188 days all time (6.2 months). Epoch: frontier compute grows 4–6× a year.
    const metr=fitSeries(TREND_SERIES.find((s)=>s.key==="agent-horizon")!);
    if(metr.kind!=="exponential")throw new Error("expected exponential");
    expect(metr.doublingYears*12).toBeGreaterThan(4);
    expect(metr.doublingYears*12).toBeLessThan(8);
    const epoch=fitSeries(TREND_SERIES.find((s)=>s.key==="training-compute")!);
    if(epoch.kind!=="exponential")throw new Error("expected exponential");
    expect(epoch.annualFactor).toBeGreaterThan(3.5);
    expect(epoch.annualFactor).toBeLessThan(6.5);
  });
  it("builds every chart and lists future timeline crossings in order",()=>{
    for(const series of TREND_SERIES)expect(()=>buildTrendChart(series,{now:2026.98})).not.toThrow();
    const crossings=timelineCrossings(Date.parse("2026-12-24T12:00:00Z"));
    expect(crossings.every((c)=>!c.stale)).toBe(true);
    expect(crossings.length).toBeGreaterThan(0);
    for(let i=1;i<crossings.length;i++)expect(crossings[i].year).toBeGreaterThanOrEqual(crossings[i-1].year);
    for(const c of crossings){expect(c.year).toBeGreaterThan(2026);expect(c.year).toBeLessThanOrEqual(2045);}
  });
  it("marks timeline crossings from stale data",()=>{
    const later=timelineCrossings(Date.parse("2028-06-01T00:00:00Z"));
    expect(later.length).toBeGreaterThan(0);
    for(const c of later){expect(c.stale).toBe(true);expect(c.detail).toContain("stale data");}
  });
  it("gives every series a cadence that starts current at retrieval",()=>{
    for(const series of TREND_SERIES){
      const retrieved=Math.min(...series.sources.map((s)=>Date.parse(s.retrieved_at)));
      expect(trendFreshness(series,retrieved).status,series.key).toBe("current");
      expect(series.cadence.note.length).toBeGreaterThan(10);
    }
  });
});
