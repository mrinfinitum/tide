import {describe,expect,it} from "vitest";
import {FORECASTS} from "./forecasts";
import {OUTSIDE_FORECASTS} from "./outside-forecasts";
import {SLIDER_FIRST,SLIDER_LAST,yearViews} from "./year-view";
import {filterRecords,latestRecords} from "./records";

const NOW=Date.UTC(2026,11,28);

describe("year views",()=>{
  const views=yearViews(NOW);
  it("starts in 2022, the year ChatGPT launched, citing OpenAI's own announcement",()=>{
    expect(SLIDER_FIRST).toBe(2022);
    const first=views[0];
    expect(first.milestones).toHaveLength(1);
    expect(first.milestones[0].date).toBe("2022-11-30");
    expect(first.milestones[0].source.url).toMatch(/^https:\/\/openai\.com\//);
    expect(views.filter((v)=>v.milestones.length)).toHaveLength(1);
  });
  it("shows past years as measurements only, never projections",()=>{
    for(const view of views.filter((v)=>v.year<2026)){
      for(const trend of view.trends){
        expect(trend.kind,`${view.year} ${trend.key}`).toBe("measured");
        expect(trend.range).toBeNull();
        if(trend.asOf!==null)expect(trend.asOf).toBeLessThan(view.year);
      }
    }
  });
  it("lists each year's verified incidents, every one exactly once",()=>{
    const verified=filterRecords(latestRecords(),{status:"verified"}).map((r)=>r.record);
    for(const view of views){
      const expected=verified.filter((r)=>r.occurred_at.startsWith(String(view.year))).map((r)=>r.id).sort();
      expect(view.incidents.map((i)=>i.id).sort(),String(view.year)).toEqual(expected);
    }
    expect(views.find((v)=>v.year===2024)!.incidents.length).toBeGreaterThan(0);
  });
  it("covers every year from 2022 to 2045",()=>{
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
