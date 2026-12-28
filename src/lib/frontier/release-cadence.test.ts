import {describe,expect,it} from "vitest";
import {cadenceEstimate,median,releaseEvents} from "./release-cadence";

const releases=[
  {name:"A",date:"2026-01-01"},
  {name:"B",date:"2026-03-02"}, // 60 days
  {name:"C",date:"2026-04-21"}, // 50
  {name:"D",date:"2026-07-30"}, // 100
];

describe("release cadence",()=>{
  it("takes the median of the gaps, rounding the middle of an even count",()=>{
    expect(median([50,60,100])).toBe(60);
    expect(median([50,60])).toBe(55);
    expect(median([61,60])).toBe(61);
  });
  it("adds the median gap to the last release, with the shortest and longest gaps as the range",()=>{
    const e=cadenceEstimate(releases,new Date("2026-08-01T12:00:00Z"))!;
    expect(e.last.names).toEqual(["D"]);
    expect(e.gaps).toEqual([60,50,100]);
    expect(e.medianGap).toBe(60);
    expect(e.expected).toBe("2026-09-28");
    expect(e.earliest).toBe("2026-09-18");
    expect(e.latest).toBe("2026-11-07");
    expect(e.due).toBe(false);
    expect(e.overdue).toBe(false);
  });
  it("sorts releases first and uses only the most recent gaps",()=>{
    const e=cadenceEstimate([...releases].reverse(),new Date("2026-08-01T00:00:00Z"),2)!;
    expect(e.gaps).toEqual([50,100]);
    expect(e.medianGap).toBe(75);
  });
  it("says when the expected date has passed, and when the whole range has",()=>{
    expect(cadenceEstimate(releases,new Date("2026-10-01T00:00:00Z"))!.due).toBe(true);
    const late=cadenceEstimate(releases,new Date("2026-11-08T00:00:00Z"))!;
    expect(late.overdue).toBe(true);
    expect(late.due).toBe(false);
  });
  it("counts launches within a week of each other as one event, dated by the first",()=>{
    const events=releaseEvents([{name:"Opus",date:"2026-09-22"},{name:"Sonnet",date:"2026-09-28"},{name:"Next",date:"2026-10-06"}]);
    expect(events).toEqual([{date:"2026-09-22",names:["Opus","Sonnet"]},{date:"2026-10-06",names:["Next"]}]);
    const e=cadenceEstimate([...releases,{name:"D2",date:"2026-08-04"}],new Date("2026-08-05T00:00:00Z"))!;
    expect(e.last.names).toEqual(["D","D2"]);
    expect(e.gaps).toEqual([60,50,100]);
  });
  it("needs three releases before calling anything a pattern",()=>{
    expect(cadenceEstimate(releases.slice(0,2),new Date())).toBeNull();
  });
});
