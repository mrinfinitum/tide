import {describe,expect,it} from "vitest";
import {CPI_ANNUAL,PJM_STATES,PRICE_FORECAST,PRICE_FORECAST_SOURCE,RESIDENTIAL_ANNUAL,RETAIL_PRICE_SOURCE,STATE_YEAR_TO_DATE,
  isPastNextRelease,percentChange,priceSummary,priceVsInflation,stateChanges} from "./power-bills";
import {ALL_FINDINGS,EVIDENCE_CHECKED_AT,VERDICTS} from "./data-center-bills";

describe("US household electricity prices",()=>{
  it("indexes the price and inflation to the first shared year",()=>{
    const points=priceVsInflation();
    expect(points.map((p)=>p.year)).toEqual([2019,2020,2021,2022,2023,2024,2025]);
    expect(points[0]).toMatchObject({electricity:100,inflation:100,cents:13.01});
    expect(points.at(-1)!.electricity).toBeCloseTo((17.23/13.01)*100,6);
    expect(points.at(-1)!.inflation).toBeCloseTo((321.943/255.657)*100,6);
  });
  it("summarises the rise against inflation from the stored tables",()=>{
    const summary=priceSummary();
    expect(summary.electricityChange).toBeCloseTo(32.44,2);
    expect(summary.inflationChange).toBeCloseTo(25.93,2);
    expect(summary.realChange).toBeCloseTo(5.17,2);
    // Year on year: 2024 is a near tie, so the page shows the figures rather than a count of years.
    const y2024=priceVsInflation().find((p)=>p.year===2024)!;
    expect(y2024.electricityYoY).toBeCloseTo(3.0,1);
    expect(y2024.inflationYoY).toBeCloseTo(2.95,2);
    expect(priceVsInflation()[0].electricityYoY).toBeNull();
    expect(summary.yearToDate.change).toBeCloseTo(5.87,2);
    expect(summary.month).toMatchObject({name:"October",now:18.64,before:17.95});
    expect(summary.month.change).toBeCloseTo(3.84,2);
  });
  it("ranks every state and DC by its year-to-date change, marking PJM's",()=>{
    const states=stateChanges();
    expect(states).toHaveLength(51);
    expect(states[0]).toMatchObject({state:"Hawaii",now:46.97,before:40.29,pjm:false});
    expect(states[0].change).toBeCloseTo(16.58,2);
    expect(states[1].state).toBe("District of Columbia");
    expect(states.at(-1)).toMatchObject({state:"Connecticut",pjm:false});
    expect(states.at(-1)!.change).toBeCloseTo(-9.19,2);
    expect(states.find((s)=>s.state==="Virginia")!.pjm).toBe(true);
    expect(states.filter((s)=>s.pjm)).toHaveLength(14);
    for(const state of PJM_STATES)expect(STATE_YEAR_TO_DATE[state]).toBeDefined();
  });
  it("computes percent change",()=>{
    expect(percentChange(110,100)).toBeCloseTo(10,10);
    expect(percentChange(90,100)).toBeCloseTo(-10,10);
  });
  it("marks the stored tables stale once EIA's next release date arrives",()=>{
    expect(isPastNextRelease(new Date("2027-01-24T23:00:00Z"),RETAIL_PRICE_SOURCE.nextReleaseAt)).toBe(false);
    expect(isPastNextRelease(new Date("2027-01-25T00:00:00Z"),RETAIL_PRICE_SOURCE.nextReleaseAt)).toBe(true);
  });
  it("keeps sources and dates in order",()=>{
    expect(RETAIL_PRICE_SOURCE.releasedAt<RETAIL_PRICE_SOURCE.nextReleaseAt).toBe(true);
    expect(RETAIL_PRICE_SOURCE.retrievedAt>=RETAIL_PRICE_SOURCE.releasedAt).toBe(true);
    expect(PRICE_FORECAST_SOURCE.retrievedAt>=PRICE_FORECAST_SOURCE.releasedAt).toBe(true);
    expect(Object.keys(CPI_ANNUAL)).toEqual(Object.keys(RESIDENTIAL_ANNUAL));
    expect(PRICE_FORECAST[2027]).toBeGreaterThan(PRICE_FORECAST[2026]);
  });
});

describe("data center evidence",()=>{
  it("cites every finding with a publisher, a date no later than the check and a secure link",()=>{
    const ids=new Set<string>();
    for(const finding of ALL_FINDINGS){
      expect(ids.has(finding.id)).toBe(false);ids.add(finding.id);
      expect(finding.source.publisher.length).toBeGreaterThan(3);
      expect(finding.source.title.length).toBeGreaterThan(3);
      expect(finding.source.url).toMatch(/^https:\/\//);
      expect(finding.source.date).toMatch(/^\d{4}(-\d{2}(-\d{2})?)?$/);
      expect(finding.source.date<=EVIDENCE_CHECKED_AT).toBe(true);
      expect(finding.text.trim()).toBe(finding.text);
    }
  });
  it("gives a verdict for each place without claiming a national link",()=>{
    expect(VERDICTS.map((v)=>v.verdict)).toEqual(["confirmed","not-supported","not-measured"]);
  });
});

describe("source dates",()=>{
  it("formats full, month and year dates",async()=>{
    const {sourceDate}=await import("./data-center-bills");
    expect(sourceDate("2026-12-22")).toBe("Dec 22, 2026");
    expect(sourceDate("2026-07")).toBe("Jul 2026");
    expect(sourceDate("2026")).toBe("2026");
  });
});
