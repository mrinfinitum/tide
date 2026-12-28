import {describe,expect,it} from "vitest";
import {FORECASTS} from "./forecasts";
import {OUTSIDE_FORECASTS} from "./outside-forecasts";
import {SLIDER_FIRST,SLIDER_LAST,yearViews} from "./year-view";

const NOW=Date.UTC(2026,11,28);

describe("year views",()=>{
  const views=yearViews(NOW);
  it("covers every year from 2026 to 2045",()=>{
    expect(views.map((v)=>v.year)).toEqual(Array.from({length:SLIDER_LAST-SLIDER_FIRST+1},(_,i)=>SLIDER_FIRST+i));
  });
  it("counts forecasts due by each year, and all of them by 2045",()=>{
    expect(views.find((v)=>v.year===2029)!.dueBy).toHaveLength(0);
    expect(views.find((v)=>v.year===2030)!.dueBy).toHaveLength(FORECASTS.filter((f)=>f.horizon===2030).length);
    expect(views.find((v)=>v.year===2030)!.dueThisYear).toBe(FORECASTS.filter((f)=>f.horizon===2030).length);
    expect(views.at(-1)!.dueBy).toHaveLength(FORECASTS.length);
  });
  it("labels the current year measured where data exists and later years as projections with a range",()=>{
    const now=views.find((v)=>v.year===2026)!;
    expect(now.trends.find((t)=>t.key==="people-online")!.kind).toBe("measured");
    const later=views.find((v)=>v.year===2040)!;
    for(const trend of later.trends){
      expect(trend.kind).toBe("projected");
      const [low,high]=trend.range!.split(" to ");
      expect(low,trend.key).not.toBe(high);
    }
  });
  it("shows each outside forecast in its own year, and none past 2045",()=>{
    const shown=views.flatMap((v)=>v.outside.map((o)=>o.what));
    expect(shown).toEqual(expect.arrayContaining(OUTSIDE_FORECASTS.filter((o)=>o.year<=2045).map((o)=>o.what)));
    expect(shown).not.toContain(OUTSIDE_FORECASTS.find((o)=>o.year===2047)?.what);
  });
  it("lists forecasts due by a year in order of when they fall due", () => {
    const due = yearViews(Date.UTC(2026, 11, 28)).find((v) => v.year === 2035)!.dueBy;
    for (let i = 1; i < due.length; i++) {
      const [a, b] = [due[i - 1], due[i]];
      expect(a.horizon < b.horizon || (a.horizon === b.horizon && a.id.localeCompare(b.id) < 0)).toBe(true);
    }
  });
});
