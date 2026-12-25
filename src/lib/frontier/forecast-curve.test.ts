import {describe, expect, it} from "vitest";
import {CURVE_VIEW, forecastCurve} from "./forecast-curve";

describe("forecast card curve", () => {
  const curve = forecastCurve(2027, [2030, 2035, 2045]);

  it("places time in proportion so each dot and label share an x position", () => {
    const span = CURVE_VIEW.width - 2 * CURVE_VIEW.padX;
    for (const dot of curve.dots) {
      expect(dot.x).toBeCloseTo(CURVE_VIEW.padX + ((dot.year - 2027) / 18) * span, 1);
      expect(dot.xPercent).toBeCloseTo((dot.x / CURVE_VIEW.width) * 100, 1);
    }
    expect(curve.now.x).toBe(CURVE_VIEW.padX);
    expect(curve.dots.at(-1)?.x).toBe(CURVE_VIEW.width - CURVE_VIEW.padX);
  });

  it("starts at the baseline, ends at the top and rises throughout", () => {
    expect(curve.now.y).toBe(CURVE_VIEW.base);
    expect(curve.dots.at(-1)?.y).toBe(CURVE_VIEW.top);
    const ys = curve.dots.map((d) => d.y);
    expect([...ys].sort((a, b) => b - a)).toEqual(ys);
  });

  it("draws the path through the dots", () => {
    const vertices = [...curve.path.matchAll(/[ML]([\d.]+) ([\d.]+)/g)].map((m) => ({x: Number(m[1]), y: Number(m[2])}));
    for (const dot of curve.dots) {
      const nearest = vertices.reduce((best, v) => Math.abs(v.x - dot.x) < Math.abs(best.x - dot.x) ? v : best);
      expect(Math.abs(nearest.y - dot.y)).toBeLessThan(2.5);
    }
  });

  it("drops horizons already past and refuses a start after the end", () => {
    expect(forecastCurve(2031, [2030, 2035, 2045]).dots.map((d) => d.year)).toEqual([2035, 2045]);
    expect(() => forecastCurve(2045, [2045])).toThrow();
  });
});
