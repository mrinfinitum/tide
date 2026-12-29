import {describe,expect,it} from "vitest";
import {PROJECT_TO,buildTrendChart,formatTick,formatValue,type TrendSeries} from "./trend-chart";

const source={title:"t",publisher:"p",uri:"https://example.org",published:"2025-01",retrieved_at:"2026-12-24T00:00:00Z",content_hash:"0".repeat(64)};
const doubling:TrendSeries={
  key:"test",title:"Test",question:"q",unit:"minutes",model:"exponential",caveat:"c",cadence:{kind:"rolling",days:90,note:"n"},floor:0.01,ceiling:60*2000,
  sources:[source],
  thresholds:[{value:60*8,label:"A work day"},{value:0.5,label:"Already passed"}],
  // Doubles every year from 1 minute in mid-2020.
  observations:[2020,2021,2022,2023,2024].map((year,i)=>({label:String(year),date:String(year),value:2**i,source:0})),
};

describe("formatValue",()=>{
  it("reads durations the way people say them",()=>{
    expect(formatValue("minutes",0.5)).toBe("30 sec");
    expect(formatValue("minutes",59)).toBe("59 min");
    expect(formatValue("minutes",137)).toBe("2.3 hours");
    expect(formatValue("minutes",60*167)).toBe("167 hours");
  });
  it("writes compute in scientific notation and shares as percentages",()=>{
    expect(formatValue("flop",2.1e25)).toBe("2.1×10²⁵ FLOP");
    expect(formatValue("flop",1e24)).toBe("1×10²⁴ FLOP");
    expect(formatValue("percent",51.04)).toBe("51%");
    expect(formatValue("percent",4.27)).toBe("4.3%");
    expect(formatTick("flop",1e26)).toBe("10²⁶");
    expect(formatTick("minutes",1/60)).toBe("1 sec");
    expect(formatTick("minutes",1)).toBe("1 min");
    expect(formatTick("minutes",60)).toBe("1 hr");
    expect(formatTick("minutes",120)).toBe("2 hrs");
    expect(formatTick("minutes",60e3)).toBe("1k hrs");
    expect(formatTick("minutes",60e6)).toBe("1M hrs");
    expect(formatTick("minutes",60e9)).toBe("1B hrs");
  });
});

describe("time axis",()=>{
  it("puts a minutes axis on round amounts of time, inside its range",()=>{
    const ticks=buildTrendChart({...doubling,unit:"minutes",floor:0.01,ceiling:1e6},{now:2026.97}).yTicks.map((t)=>t.label);
    expect(ticks.slice(0,4)).toEqual(["1 sec","1 min","1 hr","1k hrs"]);
    for(const label of ticks)expect(label).toMatch(/^1[kMBT]? (sec|min|hrs?)$/);
  });
});

describe("buildTrendChart",()=>{
  const chart=buildTrendChart(doubling,{now:2026.97});
  it("keeps observed points inside the plot, oldest on the left",()=>{
    for(const point of chart.points){
      expect(point.x).toBeGreaterThanOrEqual(chart.plot.left);
      expect(point.x).toBeLessThanOrEqual(chart.plot.right);
      expect(point.y).toBeGreaterThanOrEqual(chart.plot.top);
      expect(point.y).toBeLessThanOrEqual(chart.plot.bottom);
    }
    expect(chart.points[0].x).toBeLessThan(chart.points.at(-1)!.x);
    expect(chart.points[0].y).toBeGreaterThan(chart.points.at(-1)!.y);
  });
  it("marks future threshold crossings only",()=>{
    const workDay=chart.thresholds.find((t)=>t.label==="A work day")!;
    // 1 min in mid-2020 doubling yearly reaches 480 min after log2(480) ≈ 8.9 years.
    expect(workDay.crossing).toBeCloseTo(2020.5+Math.log2(480),6);
    expect(workDay.crossingX).not.toBeNull();
    expect(chart.thresholds.find((t)=>t.label==="Already passed")!.crossing).toBeNull();
  });
  it("stretches the axis so the projection runs all the way to 2045",()=>{
    expect(chart.exitsAt).toBeNull();
    expect(chart.beyondData).toBe(true);
    expect(chart.samples.at(-1)!.year).toBe(PROJECT_TO);
    const last=chart.samples.find((s)=>s.year===PROJECT_TO-1)!;
    expect(last.y).not.toBeNull();
    expect(last.y!).toBeGreaterThanOrEqual(chart.plot.top);
    expect(chart.endY).not.toBeNull();
    // The axis now reaches past the series' own ceiling (120,000 minutes).
    expect(Math.max(...chart.yTicks.map((t)=>t.y))).toBeLessThanOrEqual(chart.plot.bottom);
  });
  it("labels history as fitted and the future as projected, with a band",()=>{
    const past=chart.samples.find((s)=>s.year===2022)!,future=chart.samples.find((s)=>s.year===2027)!;
    expect(past.projected).toBe(false);
    expect(past.band).toBeNull();
    expect(future.projected).toBe(true);
    expect(future.band).toMatch(/–/);
    expect(chart.summary).toContain("doubling every 12 months");
  });
});
