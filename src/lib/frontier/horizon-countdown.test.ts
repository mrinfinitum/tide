import {describe, expect, it} from "vitest";
import {horizonCountdown} from "./horizon-countdown";

describe("horizonCountdown", () => {
  it("counts whole years left and the share of time passed since the 2026 baseline", () => {
    const now = Date.UTC(2028, 0, 1);
    expect(horizonCountdown(2030, now).yearsLeft).toBe(2);
    expect(horizonCountdown(2030, now).elapsed).toBeCloseTo(0.5, 2); // the second half holds 29 February 2028, so a hair under half
    expect(horizonCountdown(2045, now).yearsLeft).toBe(17);
    expect(horizonCountdown(2045, now).elapsed).toBeCloseTo(2 / 19, 2);
  });

  it("stays between 0 and 1", () => {
    expect(horizonCountdown(2030, Date.UTC(2025, 5, 1)).elapsed).toBe(0);
    expect(horizonCountdown(2030, Date.UTC(2031, 5, 1))).toEqual({horizon: 2030, yearsLeft: 0, elapsed: 1});
  });

  it("treats a horizon at or before the baseline as reached", () => {
    expect(horizonCountdown(2026, Date.UTC(2026, 3, 1)).elapsed).toBe(1);
  });
});
