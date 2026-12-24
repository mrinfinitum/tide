import {describe,expect,it} from "vitest";
import {FORECASTS,FORECAST_THEMES,SIGNALS,SIGNAL_MATURITY,forecastsFor,signalFor} from "./forecasts";
import {getRecord} from "./records";

describe("forecasts",()=>{
  it("uses unique IDs whose year matches the horizon",()=>{
    const ids=FORECASTS.map((forecast)=>forecast.id);
    expect(new Set(ids).size).toBe(ids.length);
    for(const forecast of FORECASTS)expect(forecast.id.startsWith(`FC-${forecast.horizon}-`)).toBe(true);
  });
  it("cites only signals or records that exist",()=>{
    for(const forecast of FORECASTS)for(const ref of forecast.signals){
      expect(Boolean(signalFor(ref)||getRecord(ref)),`${forecast.id} → ${ref}`).toBe(true);
    }
  });
  it("labels the maturity of every signal and keeps its hash and retrieval time",()=>{
    for(const signal of SIGNALS){
      expect(SIGNAL_MATURITY[signal.key],signal.key).toBeDefined();
      expect(signal.content_hash).toMatch(/^[0-9a-f]{64}$/);
      expect(signal.uri.startsWith("https://")).toBe(true);
      expect(Number.isNaN(Date.parse(signal.retrieved_at))).toBe(false);
    }
  });
  it("gives every theme at least one forecast and states how each could be wrong",()=>{
    for(const theme of FORECAST_THEMES)expect(forecastsFor({theme:theme.key}).length).toBeGreaterThan(0);
    for(const forecast of FORECASTS)expect(forecast.wrongIf.length).toBeGreaterThan(20);
  });
});
