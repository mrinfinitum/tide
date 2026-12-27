import {describe,expect,it} from "vitest";
import {CONCEPT_RENDERS} from "./concept-renders";
import {FORECASTS} from "./forecasts";

describe("concept renders",()=>{
  it("each illustrates a real forecast, once, with a unique key",()=>{
    const ids=new Set(FORECASTS.map((forecast)=>forecast.id));
    for(const render of CONCEPT_RENDERS)expect(ids.has(render.forecast),render.key).toBe(true);
    expect(new Set(CONCEPT_RENDERS.map((r)=>r.forecast)).size).toBe(CONCEPT_RENDERS.length);
    expect(new Set(CONCEPT_RENDERS.map((r)=>r.key)).size).toBe(CONCEPT_RENDERS.length);
  });
  it("has a title, caption and screen-reader description that say it is a concept",()=>{
    for(const render of CONCEPT_RENDERS){
      expect(render.title.length,render.key).toBeGreaterThan(0);
      expect(render.caption.length,render.key).toBeGreaterThan(40);
      expect(render.label,render.key).toMatch(/^Concept render of /);
    }
  });
  it("covers every chapter of the forecast",()=>{
    const themes=new Set(CONCEPT_RENDERS.map((r)=>FORECASTS.find((f)=>f.id===r.forecast)!.theme));
    expect(themes).toEqual(new Set(["delegation","identity","infrastructure","breakage","physical"]));
  });
});
