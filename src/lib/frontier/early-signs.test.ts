import {describe,expect,it} from "vitest";
import {FORECASTS} from "./forecasts";
import {SIGHTINGS,SIGHTINGS_CHECKED,earlySignsSummary,sightingDate,watchViews} from "./early-signs";

describe("early signs", () => {
  it("points every sighting at a real forecast watch item", () => {
    for (const s of SIGHTINGS) {
      const forecast = FORECASTS.find((f) => f.id === s.forecast);
      expect(forecast, s.what).toBeDefined();
      expect(s.watch).toBeGreaterThanOrEqual(0);
      expect(s.watch).toBeLessThan(forecast!.watch.length);
    }
  });

  it("keeps a source, retrieval time and hash for every sighting", () => {
    for (const s of SIGHTINGS) {
      expect(s.sources.length, s.what).toBeGreaterThan(0);
      for (const src of s.sources) {
        expect(src.url).toMatch(/^https:\/\//);
        expect(src.content_hash).toMatch(/^[0-9a-f]{64}$/);
        expect(src.retrieved_at).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
      }
    }
  });

  it("dates every sighting on or before the day it was checked", () => {
    for (const s of SIGHTINGS) {
      expect(s.date, s.what).toMatch(/^\d{4}(-\d{2}(-\d{2})?)?$/);
      expect(s.date <= SIGHTINGS_CHECKED, s.what).toBe(true);
      for (const src of s.sources) expect(src.retrieved_at.slice(0, 10) >= s.date.slice(0, 10), s.what).toBe(true);
    }
  });

  it("takes the furthest stage seen as a watch item's status", () => {
    const fake = {id: "FC-2035-06", watch: ["a", "b", "c", "d"]};
    const views = watchViews(fake);
    expect(views.map((v) => v.status)).toEqual(["first-signs", "first-signs", "spreading", "none"]);
    expect(views[2].sightings.map((s) => s.date)).toEqual(["2026-07-08", "2024-12-10"]);
  });

  it("counts watch items seen across all forecasts", () => {
    const summary = earlySignsSummary();
    expect(summary.watchItems).toBe(FORECASTS.reduce((n, f) => n + f.watch.length, 0));
    expect(summary.seen).toBeLessThanOrEqual(summary.watchItems);
    expect(summary.spreading).toBeLessThanOrEqual(summary.seen);
    expect(summary.sightings).toBe(SIGHTINGS.length);
  });

  it("formats dates only as precisely as the source gives them", () => {
    expect(sightingDate("2026-07-08")).toBe("8 Jul 2026");
    expect(sightingDate("2026-10")).toBe("Oct 2026");
    expect(sightingDate("2026")).toBe("2026");
  });
});
