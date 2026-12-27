import {describe,expect,it} from "vitest";
import {annualGrowth,formatRating,formatWatts,humanityKardashev,kardashevRating,twhPerYearToWatts,yearsToReach,TYPE_WATTS} from "./scale";
import {WORLD_ENERGY_SOURCE,WORLD_ENERGY_TWH} from "./world-energy";

describe("Kardashev scale",()=>{
  it("follows Sagan's formula at the type boundaries",()=>{
    expect(kardashevRating(1e6)).toBe(0);
    expect(kardashevRating(TYPE_WATTS.I)).toBeCloseTo(1,12);
    expect(kardashevRating(TYPE_WATTS.II)).toBeCloseTo(2,12);
    expect(kardashevRating(TYPE_WATTS.III)).toBeCloseTo(3,12);
    expect(kardashevRating(0)).toBeNull();
    expect(kardashevRating(-5)).toBeNull();
  });
  it("turns a year's energy into average power",()=>{
    // 8,766 TWh in a year is an average of exactly one terawatt.
    expect(twhPerYearToWatts(8766)).toBeCloseTo(1e12,0);
  });
  it("computes growth and the years a target takes",()=>{
    expect(annualGrowth(100,121,2)).toBeCloseTo(0.1,12);
    expect(annualGrowth(0,121,2)).toBeNull();
    expect(yearsToReach(100,121,0.1)).toBeCloseTo(2,12);
    expect(yearsToReach(200,100,0.1)).toBe(0);
    expect(yearsToReach(100,121,0)).toBeNull();
    expect(yearsToReach(100,121,-0.01)).toBeNull();
  });
  it("rates humanity from the stored series, reproducibly",()=>{
    const reading=humanityKardashev();
    expect(reading.latest.year).toBe(2025);
    expect(reading.latest.twh).toBe(166753.6);
    // 166,753.6 TWh / 8,766 h ≈ 1.902e13 W → (13.279 − 6) / 10.
    expect(reading.latest.watts).toBeCloseTo(1.9023e13,-9);
    expect(formatRating(reading.latest.rating)).toBe("0.728");
    expect(reading.decadeAgo?.year).toBe(2015);
    expect(reading.decadeGrowth!).toBeCloseTo((166753.6/145499.6)**0.1-1,12);
    expect(reading.timesToTypeI).toBeCloseTo(1e16/reading.latest.watts,6);
    expect(reading.yearsToTypeI!).toBeGreaterThan(400);
    expect(reading.history[0].year).toBe(1800);
    expect(reading.source).toBe(WORLD_ENERGY_SOURCE);
  });
  it("keeps the stored series in order, positive and dated no later than its edition",()=>{
    const years=WORLD_ENERGY_TWH.map(([year])=>year);
    expect(years).toEqual([...years].sort((a,b)=>a-b));
    expect(WORLD_ENERGY_TWH.every(([,twh])=>twh>0)).toBe(true);
    expect(Math.max(...years)).toBeLessThan(Number(WORLD_ENERGY_SOURCE.publishedAt.slice(0,4)));
    expect(WORLD_ENERGY_SOURCE.retrievedAt>=WORLD_ENERGY_SOURCE.publishedAt).toBe(true);
  });
  it("formats watts in scientific notation",()=>{
    expect(formatWatts(1.9023e13)).toBe("1.90 × 10¹³ W");
    expect(formatWatts(1e16)).toBe("1.00 × 10¹⁶ W");
  });
});
