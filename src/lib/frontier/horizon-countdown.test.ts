import {describe, expect, it} from "vitest";
import {horizonCountdown, timeUntil} from "./horizon-countdown";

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

describe("timeUntil", () => {
  const target = Date.UTC(2045, 0, 1);
  it("counts whole years, then days and the clock", () => {
    expect(timeUntil(target, Date.UTC(2026, 11, 27, 16, 30, 15))).toEqual({years: 18, days: 4, hours: 7, minutes: 29, seconds: 45, done: false});
  });
  it("puts a leap day in the days, not the years", () => {
    // 1 Mar 2044 to 1 Jan 2045 is 306 days; from 28 Feb 2044 it is 308, because 2044 has a 29 February.
    expect(timeUntil(target, Date.UTC(2044, 1, 28))).toMatchObject({years: 0, days: 308});
    expect(timeUntil(target, Date.UTC(2044, 2, 1))).toMatchObject({years: 0, days: 306});
  });
  it("is exactly whole years on the same date and time", () => {
    expect(timeUntil(target, Date.UTC(2030, 0, 1))).toEqual({years: 15, days: 0, hours: 0, minutes: 0, seconds: 0, done: false});
  });
  it("rounds down to the second and stops at zero", () => {
    expect(timeUntil(target, target - 1500)).toMatchObject({years: 0, days: 0, seconds: 1});
    expect(timeUntil(target, target + 1)).toEqual({years: 0, days: 0, hours: 0, minutes: 0, seconds: 0, done: true});
  });
});
