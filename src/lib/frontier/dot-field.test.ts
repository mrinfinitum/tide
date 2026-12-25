import {describe, expect, it} from "vitest";
import {DOT_FIELD, dotField, swell} from "./dot-field";

describe("dot terrain", () => {
  it("keeps swell heights between 0 and 1", () => {
    for (let i = 0; i < 200; i++) {
      const h = swell(i * 0.37 - 30, i * 0.11, i * 0.9);
      expect(h).toBeGreaterThanOrEqual(0);
      expect(h).toBeLessThanOrEqual(1);
    }
  });

  it("places every dot on the canvas with a valid opacity step", () => {
    const dots = dotField(1200, 360, 12.5);
    expect(dots.length).toBeGreaterThan(500);
    for (const dot of dots) {
      expect(dot.y).toBeGreaterThanOrEqual(0);
      expect(dot.y).toBeLessThanOrEqual(363);
      expect(dot.x).toBeGreaterThan(-DOT_FIELD.gap * 2);
      expect(dot.x).toBeLessThan(1200 + DOT_FIELD.gap * 2);
      expect(dot.level).toBeGreaterThanOrEqual(1);
      expect(dot.level).toBeLessThanOrEqual(DOT_FIELD.levels);
      expect(dot.r).toBeGreaterThan(0);
    }
  });

  it("draws nothing on an empty canvas and stays deterministic", () => {
    expect(dotField(0, 300, 1)).toEqual([]);
    expect(dotField(800, 300, 4)).toEqual(dotField(800, 300, 4));
  });
});
