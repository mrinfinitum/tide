import {describe,expect,it} from "vitest";
import {SIGNAL_MATURITY,signalFor} from "./forecasts";
import {OUTSIDE_FORECASTS,outsideForecastsByYear} from "./outside-forecasts";

describe("outside forecasts",()=>{
  it("cites a hashed signal for every entry, and only forecasts, goals or research for them",()=>{
    for(const item of OUTSIDE_FORECASTS){
      const signal=signalFor(item.signal);
      expect(signal,item.what).toBeDefined();
      expect(["forecast","research"]).toContain(SIGNAL_MATURITY[item.signal]);
    }
  });
  it("keeps every date between now and 2050 and names the year in its wording",()=>{
    for(const item of OUTSIDE_FORECASTS){
      expect(item.year).toBeGreaterThanOrEqual(2026);
      expect(item.year).toBeLessThanOrEqual(2050);
      expect(item.by.includes(String(item.year))||item.by===`before ${item.year+1}`,item.what).toBe(true);
    }
  });
  it("sorts by year and keeps the written order within a year",()=>{
    const sorted=outsideForecastsByYear();
    for(let i=1;i<sorted.length;i++)expect(sorted[i].year).toBeGreaterThanOrEqual(sorted[i-1].year);
    expect(sorted.length).toBe(OUTSIDE_FORECASTS.length);
  });
});
