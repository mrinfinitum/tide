import {describe, expect, it} from "vitest";
import {ASCII_RAMP, asciiFrame, valueNoise} from "./ascii-field";
import {agentGreetingGrid} from "./agent-greeting";

describe("ascii field", () => {
  it("keeps value noise in range and continuous", () => {
    for (let i = 0; i < 200; i++) {
      const v = valueNoise(i * 0.37, i * 0.11);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }
    expect(Math.abs(valueNoise(3.5, 2.5) - valueNoise(3.5001, 2.5))).toBeLessThan(0.01);
  });

  it("draws every mark cell with a dense ramp character, so the FD shape never disappears", () => {
    const {mask, text} = agentGreetingGrid();
    for (const t of [0, 1.3, 7.9, 42]) {
      const frame = asciiFrame(mask, text, t);
      frame.forEach((row, r) => row.forEach((cell, c) => {
        if (mask[r][c]) {
          expect(ASCII_RAMP.indexOf(cell.ch)).toBeGreaterThanOrEqual(5);
          expect(cell.alpha).toBeGreaterThanOrEqual(0.55);
        } else expect(cell.alpha).toBeLessThan(0.6);
      }));
    }
  });

  it("is deterministic for a given time and changes over time", () => {
    const {mask, text} = agentGreetingGrid();
    const chars = (t: number) => asciiFrame(mask, text, t).map((row) => row.map((cell) => cell.ch).join("")).join("\n");
    expect(chars(2)).toBe(chars(2));
    expect(chars(2)).not.toBe(chars(3));
  });
});
