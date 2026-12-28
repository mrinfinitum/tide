import {describe,expect,it} from "vitest";
import {FORECASTS,FORECAST_THEMES} from "./forecasts";
import {RADAR} from "./radar";

describe("on the radar",()=>{
  it("each item has two or more independent authors, hashed sources, and real forecasts and chapters",()=>{
    expect(new Set(RADAR.map((r)=>r.key)).size).toBe(RADAR.length);
    for(const item of RADAR){
      expect(new Set(item.sources.map((s)=>s.author)).size,item.key).toBeGreaterThanOrEqual(2);
      expect(FORECAST_THEMES.some((t)=>t.key===item.theme)).toBe(true);
      for(const id of item.forecasts)expect(FORECASTS.some((f)=>f.id===id),id).toBe(true);
      for(const source of item.sources){
        expect(source.url.startsWith("https://")).toBe(true);
        expect(source.content_hash).toMatch(/^[0-9a-f]{64}$/);
        expect(Date.parse(source.published)).toBeLessThanOrEqual(Date.parse(source.retrieved_at));
      }
    }
  });
});
