import {describe,expect,it} from "vitest";
import {band,crossingYear,decimalYear,fitExponential,fitLogistic,predict,sampleTrend,tCritical95} from "./trends";

describe("decimalYear",()=>{
  it("places a bare year mid-year and a month at its middle",()=>{
    expect(decimalYear("2025")).toBe(2025.5);
    expect(decimalYear("2025-01")).toBeCloseTo(2025+0.5/12);
    expect(decimalYear("2025-12")).toBeCloseTo(2025+11.5/12);
  });
  it("rejects malformed dates",()=>{
    expect(()=>decimalYear("2025-13")).toThrow();
    expect(()=>decimalYear("25-01")).toThrow();
    expect(()=>decimalYear("2025-1")).toThrow();
  });
});

describe("fitExponential",()=>{
  const doubling=[{label:"a",date:"2020",value:1},{label:"b",date:"2021",value:2},{label:"c",date:"2022",value:4},{label:"d",date:"2023",value:8}];
  it("recovers an exact doubling every year",()=>{
    const fit=fitExponential(doubling);
    expect(fit.doublingYears).toBeCloseTo(1,10);
    expect(fit.annualFactor).toBeCloseTo(2,10);
    expect(fit.r2).toBeCloseTo(1,10);
    expect(predict(fit,2024.5)).toBeCloseTo(16,8);
  });
  it("has a zero-width band on a perfect fit and a widening one on noisy data",()=>{
    const exact=fitExponential(doubling);
    const b=band(exact,2030);
    expect(b.low).toBeCloseTo(b.high,6);
    const noisy=fitExponential([{label:"a",date:"2020",value:1},{label:"b",date:"2021",value:2.6},{label:"c",date:"2022",value:3.4},{label:"d",date:"2023",value:8.5},{label:"e",date:"2024",value:15}]);
    const near=band(noisy,2024.5),far=band(noisy,2040);
    expect(near.low).toBeLessThan(predict(noisy,2024.5));
    expect(near.high).toBeGreaterThan(predict(noisy,2024.5));
    expect(far.high/far.low).toBeGreaterThan(near.high/near.low);
  });
  it("finds when the trend crosses a threshold",()=>{
    const fit=fitExponential(doubling);
    expect(crossingYear(fit,64)).toBeCloseTo(2026.5,8);
    expect(crossingYear(fit,0)).toBeNull();
  });
  it("refuses data it cannot fit honestly",()=>{
    expect(()=>fitExponential(doubling.slice(0,2))).toThrow();
    expect(()=>fitExponential([...doubling.slice(0,3),{label:"z",date:"2024",value:0}])).toThrow();
    expect(()=>fitExponential([{label:"a",date:"2020",value:8},{label:"b",date:"2021",value:4},{label:"c",date:"2022",value:2}])).toThrow();
    expect(()=>fitExponential([{label:"a",date:"2020",value:1},{label:"b",date:"2020",value:2},{label:"c",date:"2020",value:4}])).toThrow();
  });
});

describe("fitLogistic",()=>{
  // Generated from logit(p) = 0.4 × (t − 2020.5): 50% at mid-2020.
  const shares=[2014,2016,2018,2020,2022,2024].map((year)=>({label:String(year),date:String(year),value:100/(1+Math.exp(-0.4*(year+0.5-2020.5)))}));
  it("recovers the midpoint and stays under its ceiling",()=>{
    const fit=fitLogistic(shares);
    expect(fit.slope).toBeCloseTo(0.4,8);
    expect(crossingYear(fit,50)).toBeCloseTo(2020.5,6);
    expect(predict(fit,2045)).toBeLessThan(100);
    expect(predict(fit,2045)).toBeGreaterThan(99);
    expect(crossingYear(fit,100)).toBeNull();
  });
  it("rejects shares at or beyond the ceiling",()=>{
    expect(()=>fitLogistic([...shares.slice(0,3),{label:"x",date:"2025",value:100}])).toThrow();
  });
});

describe("helpers",()=>{
  it("uses Student t for small samples",()=>{
    expect(tCritical95(1)).toBeCloseTo(12.706);
    expect(tCritical95(5)).toBeCloseTo(2.571);
    expect(tCritical95(500)).toBe(1.96);
  });
  it("samples the trend inclusively across the range",()=>{
    const fit=fitExponential([{label:"a",date:"2020",value:1},{label:"b",date:"2021",value:2},{label:"c",date:"2022",value:4}]);
    const samples=sampleTrend(fit,2020,2030,10);
    expect(samples).toHaveLength(11);
    expect(samples[0].year).toBe(2020);
    expect(samples[10].year).toBe(2030);
  });
});
