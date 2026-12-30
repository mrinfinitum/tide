import {describe,expect,it} from "vitest";
import type {PricePoint} from "./price-history";
import {changePercent,rangeStart,rangeViews,sliceRange,thinLine,withLivePrice} from "./price-ranges";

/** A daily series from `start` for `days` days, price = 100 + day index. */
function daily(start:string,days:number):PricePoint[]{
  const t0=Date.parse(`${start}T00:00:00Z`);
  return Array.from({length:days},(_,i)=>({date:new Date(t0+i*86_400_000).toISOString().slice(0,10),price:100+i}));
}

describe("rangeStart",()=>{
  it("steps back whole months, clamping to the month's length",()=>{
    expect(rangeStart("1m","2026-12-30")).toBe("2026-11-30");
    expect(rangeStart("1m","2026-03-31")).toBe("2026-02-28");
    expect(rangeStart("1m","2028-03-31")).toBe("2028-02-29");
    expect(rangeStart("3m","2026-01-15")).toBe("2025-10-15");
    expect(rangeStart("1y","2026-12-30")).toBe("2025-12-30");
    expect(rangeStart("2y","2026-12-30")).toBe("2024-12-30");
    expect(rangeStart("5y","2026-12-30")).toBe("2021-12-30");
  });
  it("starts the year to date on the last day of the year before, and all has no start",()=>{
    expect(rangeStart("ytd","2026-12-30")).toBe("2025-12-31");
    expect(rangeStart("all","2026-12-30")).toBeNull();
  });
});

describe("changePercent",()=>{
  it("is the change from the first price in percent",()=>{
    expect(changePercent(100,150)).toBe(50);
    expect(changePercent(200,150)).toBe(-25);
  });
  it("refuses a zero, negative or missing base",()=>{
    expect(changePercent(0,10)).toBeNull();
    expect(changePercent(-1,10)).toBeNull();
    expect(changePercent(Number.NaN,10)).toBeNull();
  });
});

describe("sliceRange",()=>{
  const points=daily("2025-12-01",395); // through 2026-12-30
  it("starts at the close on the range's first day",()=>{
    const month=sliceRange(points,"1m")!;
    expect(month[0].date).toBe("2026-11-30");
    expect(month.at(-1)!.date).toBe("2026-12-30");
  });
  it("measures the year to date from the last close of the year before",()=>{
    expect(sliceRange(points,"ytd")![0].date).toBe("2025-12-31");
  });
  it("uses the close before a weekend gap as the base",()=>{
    const gappy=points.filter((p)=>p.date!=="2026-11-30"&&p.date!=="2026-11-29");
    expect(sliceRange(gappy,"1m")![0].date).toBe("2026-11-28");
  });
  it("has no range the series does not reach back to, and all is everything",()=>{
    expect(sliceRange(points,"2y")).toBeNull();
    expect(sliceRange(points,"all")).toHaveLength(points.length);
    expect(sliceRange(points.slice(0,1),"all")).toBeNull();
  });
  it("does not use a base more than a week before the start",()=>{
    const hole=[{date:"2026-10-01",price:1},...daily("2026-12-10",21)];
    expect(sliceRange(hole,"1m")).toBeNull();
  });
});

describe("rangeViews",()=>{
  it("gives each covered range its base, latest close and change",()=>{
    const views=rangeViews(daily("2025-12-01",395));
    expect(views.map((v)=>v.key)).toEqual(["1m","3m","6m","ytd","1y","all"]);
    const year=views.find((v)=>v.key==="1y")!;
    expect(year.base).toEqual({date:"2025-12-30",price:129});
    expect(year.latest).toEqual({date:"2026-12-30",price:494});
    expect(year.changePercent).toBeCloseTo((494-129)/129*100,10);
    expect(year.line.length).toBeLessThanOrEqual(120);
    expect(year.line[0]).toEqual(year.base);
    expect(year.line.at(-1)).toEqual(year.latest);
  });
  it("is empty for an empty series",()=>{
    expect(rangeViews([])).toEqual([]);
  });
});

describe("thinLine",()=>{
  it("keeps the first and last points and at most max",()=>{
    const points=daily("2020-01-01",2000);
    const line=thinLine(points,50);
    expect(line).toHaveLength(50);
    expect(line[0]).toEqual(points[0]);
    expect(line.at(-1)).toEqual(points.at(-1));
    expect(thinLine(points.slice(0,10),50)).toHaveLength(10);
  });
});

describe("withLivePrice",()=>{
  const points=daily("2026-12-27",3); // 27, 28, 29
  it("adds a live price after the last close",()=>{
    expect(withLivePrice(points,{price:7,asOf:"2026-12-30T14:00:00Z"}).at(-1)).toEqual({date:"2026-12-30",price:7});
  });
  it("replaces today's point and ignores older or bad prices",()=>{
    const same=withLivePrice(points,{price:7,asOf:"2026-12-29T23:00:00Z"});
    expect(same).toHaveLength(3);
    expect(same.at(-1)).toEqual({date:"2026-12-29",price:7});
    expect(withLivePrice(points,{price:7,asOf:"2026-12-01T00:00:00Z"})).toEqual(points);
    expect(withLivePrice(points,{price:0,asOf:"2026-12-30T00:00:00Z"})).toEqual(points);
    expect(withLivePrice(points,null)).toEqual(points);
  });
});
