import {describe,expect,it} from "vitest";
import {periodsBefore,seriesMetric,yearOverYear,type SeriesPoint} from "./series-metrics";
import {AI_ECONOMY_SPECS,AI_SPECS,ECONOMY_SPECS,HOUSING_SPECS,MONEY_SPECS,POWER_SPECS} from "./series-catalog";
import {FRED_SERIES} from "@/lib/data/providers/fred-series";

/** Monthly points, newest first, ending at `end` (YYYY-MM). */
function monthly(end:string,values:number[]):SeriesPoint[]{
  const [y,m]=end.split("-").map(Number);
  return values.map((value,i)=>{const t=y*12+(m-1)-i;return{observationDate:`${Math.floor(t/12)}-${String(t%12+1).padStart(2,"0")}-01`,value};});
}
const quarterly=(end:string,values:number[])=>monthly(end,values.flatMap((v)=>[v,NaN,NaN])).filter((p)=>!Number.isNaN(p.value));
const NOW=new Date("2026-12-26T00:00:00Z");

describe("periods and growth",()=>{
  it("matches monthly and quarterly periods by month, so a gap gives null",()=>{
    const h=monthly("2026-11",Array.from({length:14},(_,i)=>100-i));
    expect(periodsBefore(h,12,"monthly")?.observationDate).toBe("2025-11-01");
    expect(periodsBefore(h.filter((p)=>p.observationDate!=="2025-11-01"),12,"monthly")).toBeNull();
    expect(periodsBefore(quarterly("2026-07",[5,4,3,2,1]),4,"quarterly")?.observationDate).toBe("2025-07-01");
  });
  it("computes year-over-year growth now and some periods ago",()=>{
    const h=monthly("2026-11",[110,108,106,104,102,101,100,100,100,100,100,100,100,99,98,97]);
    expect(yearOverYear(h,"monthly")).toBeCloseTo(10,6);
    expect(yearOverYear(h,"monthly",3)).toBeCloseTo((104/97-1)*100,6);
  });
});

describe("seriesMetric",()=>{
  const spec=(id:string)=>[...ECONOMY_SPECS,...AI_SPECS,...POWER_SPECS].find((s)=>s.id===id)!;
  it("levels: value, change in basis points over 21 trading days, and wording",()=>{
    const m=seriesMetric(spec("breakeven"),[{observationDate:"2026-12-24",value:2.4},...Array.from({length:21},(_,i)=>({observationDate:`2026-11-${String(28-i).padStart(2,"0")}`,value:i===20?2.25:2.3}))],NOW)!;
    expect(m.value).toBe("2.40%");
    expect(m.change).toBe("+15 bp 1M");
    expect(m.trend).toBe("Rising");
    expect(m.tone).toBe("neutral");
    expect(m.freshness).toBe("fresh");
    expect(m.source).toBe("FRED T5YIE");
  });
  it("growth: year-over-year value, change in points vs three months ago, good or bad tone",()=>{
    const h=monthly("2026-11",[110,108,106,104,102,101,100,100,100,100,100,100,100,99,98,97]);
    const output=seriesMetric(spec("industrial"),h,NOW)!;
    expect(output.value).toBe("+10%");
    expect(output.change).toBe(`+${(10-(104/97-1)*100).toFixed(1)} pp vs 3M ago`);
    expect(output.tone).toBe("positive");
    const price=seriesMetric(spec("power-cpi"),h,NOW)!;
    expect(price.tone).toBe("negative");
  });
  it("GDP: quarter-on-quarter growth at an annual rate",()=>{
    const m=seriesMetric(spec("gdp"),quarterly("2026-07",[101,100,99.5,99,98]),NOW)!;
    expect(m.value).toBe(`+${((Math.pow(1.01,4)-1)*100).toFixed(1)}%`);
    expect(m.trend).toBe("Expanding");
    expect(m.context).toContain(`${((101/98-1)*100).toFixed(1)}% on a year earlier`);
  });
  it("marks an old observation stale instead of showing a trend, and leaves out a series with no data",()=>{
    const m=seriesMetric(spec("jolts"),monthly("2026-05",[7000,7100,7200,7300]),NOW)!;
    expect(m.freshness).toBe("stale");
    expect(m.trend).toBe("Stale");
    expect(m.direction).toBe("flat");
    expect(seriesMetric(spec("jolts"),[],NOW)).toBeNull();
    expect(seriesMetric(spec("jolts"),undefined,NOW)).toBeNull();
  });
  it("says unavailable rather than guessing when the comparison period is missing",()=>{
    const m=seriesMetric(spec("industrial"),monthly("2026-11",[110,108]),NOW)!;
    expect(m.value).toBe("Unavailable");
    expect(m.trend).toBe("Unavailable");
  });
  it("only uses series the FRED job fetches, each once per page",()=>{
    const known=new Set<string>(FRED_SERIES.map((s)=>s.symbol));
    for(const list of [ECONOMY_SPECS,AI_SPECS,POWER_SPECS,AI_ECONOMY_SPECS,MONEY_SPECS,HOUSING_SPECS]){
      expect(list.every((s)=>known.has(s.symbol))).toBe(true);
      expect(new Set(list.map((s)=>s.id)).size).toBe(list.length);
    }
  });
});
