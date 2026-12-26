import { describe, expect, it } from "vitest";
import type { MetricDatum } from "@/lib/types/domain";
import { sourcedGroups, sourcedOnly } from "./sourced";

const metric = (id: string, sourced: boolean): MetricDatum => ({
  id, label: id, value: "1", change: "", trend: "", direction: "flat", tone: "neutral",
  ...(sourced ? { source: "FRED", observedAt: "2026-12-01" } : {}),
});

describe("sourcedOnly", () => {
  it("keeps metrics with a source and date and drops seed values", () => {
    expect(sourcedOnly([metric("cpi", true), metric("gold", false)]).map((m) => m.id)).toEqual(["cpi"]);
  });
  it("drops a metric with a source but no observation date", () => {
    expect(sourcedOnly([{ ...metric("x", false), source: "FRED" }])).toEqual([]);
  });
});

describe("sourcedGroups", () => {
  it("filters each group and drops groups left empty, keeping order", () => {
    const groups = sourcedGroups({ Inflation: [metric("cpi", true), metric("breakeven", false)], Growth: [metric("gdp", false)], Rates: [metric("effr", true)] });
    expect(Object.keys(groups)).toEqual(["Inflation", "Rates"]);
    expect(groups.Inflation.map((m) => m.id)).toEqual(["cpi"]);
  });
});
