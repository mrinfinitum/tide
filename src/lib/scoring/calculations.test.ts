import { describe, expect, it } from "vitest";
import { absoluteChange, annualizedPercentageChange, clampScore, contributionTotal, isStale, movingAverage, percentageChange, realizedPriceFromMvrv, trendDirection } from "./calculations";

describe("financial calculations", () => {
  it("calculates absolute changes", () => { expect(absoluteChange(4.4, 4.2)).toBeCloseTo(.2); });
  it("calculates percentage changes", () => { expect(percentageChange(110, 100)).toBe(10); });
  it("annualizes multi-period changes", () => { expect(annualizedPercentageChange(103, 100, 4)).toBeCloseTo(12.55, 2); expect(annualizedPercentageChange(0, 100, 4)).toBeNull(); expect(annualizedPercentageChange(103, 100, 0)).toBeNull(); });
  it("calculates moving averages without allowing invalid values",()=>{expect(movingAverage([10,20,30])).toBe(20);expect(movingAverage([])).toBeNull();expect(movingAverage([10,Number.NaN])).toBeNull();});
  it("derives realized price from MVRV safely",()=>{expect(realizedPriceFromMvrv(80000,1.6)).toBe(50000);expect(realizedPriceFromMvrv(80000,0)).toBeNull();expect(realizedPriceFromMvrv(null,1.6)).toBeNull();});
  it("returns null instead of NaN for invalid percentage changes", () => { expect(percentageChange(1, 0)).toBeNull(); expect(percentageChange(Number.NaN, 1)).toBeNull(); expect(percentageChange(null, 1)).toBeNull(); });
  it("classifies trend direction with a stability threshold", () => { expect(trendDirection(.01, .02)).toBe("stable"); expect(trendDirection(.03, .02)).toBe("rising"); expect(trendDirection(-.03, .02)).toBe("falling"); expect(trendDirection(null)).toBe("unavailable"); });
  it("bounds scores", () => { expect(clampScore(120)).toBe(100); expect(clampScore(-3)).toBe(0); expect(() => clampScore(Number.NaN)).toThrow(); });
  it("totals contributions and enforces bounds", () => { expect(contributionTotal(50, [14, 10, -4])).toBe(70); expect(contributionTotal(90, [20])).toBe(100); expect(() => contributionTotal(50, [Number.NaN])).toThrow(); });
  it("handles missing and stale timestamps", () => { const now = new Date("2026-08-26T12:00:00Z"); expect(isStale(null, now, 1_000)).toBe(true); expect(isStale(new Date("2026-08-26T11:59:30Z"), now, 60_000)).toBe(false); expect(isStale(new Date("2026-08-26T11:58:00Z"), now, 60_000)).toBe(true); });
});
