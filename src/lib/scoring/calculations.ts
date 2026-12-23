export type TrendDirection = "rising" | "falling" | "stable" | "unavailable";

function valid(value: number | null | undefined): value is number { return typeof value === "number" && Number.isFinite(value); }

export function absoluteChange(current: number | null | undefined, previous: number | null | undefined): number | null {
  return valid(current) && valid(previous) ? current - previous : null;
}

export function percentageChange(current: number | null | undefined, previous: number | null | undefined): number | null {
  if (!valid(current) || !valid(previous) || previous === 0) return null;
  return ((current - previous) / Math.abs(previous)) * 100;
}

export function annualizedPercentageChange(current: number | null | undefined, previous: number | null | undefined, periodsPerYear: number): number | null {
  if (!valid(current) || !valid(previous) || current <= 0 || previous <= 0 || !valid(periodsPerYear) || periodsPerYear <= 0) return null;
  return (Math.pow(current / previous, periodsPerYear) - 1) * 100;
}

export function movingAverage(values: readonly number[]): number | null {
  if (!values.length || values.some((value) => !valid(value))) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function realizedPriceFromMvrv(price: number | null | undefined, mvrv: number | null | undefined): number | null {
  if (!valid(price) || !valid(mvrv) || mvrv <= 0) return null;
  return price / mvrv;
}

export function trendDirection(change: number | null | undefined, threshold = 0): TrendDirection {
  if (!valid(change)) return "unavailable";
  if (Math.abs(change) <= threshold) return "stable";
  return change > 0 ? "rising" : "falling";
}

export function clampScore(score: number): number {
  if (!Number.isFinite(score)) throw new Error("Score must be finite");
  return Math.min(100, Math.max(0, score));
}

export function contributionTotal(base: number, contributions: readonly number[]): number {
  if (!valid(base) || contributions.some((n) => !valid(n))) throw new Error("Score inputs must be finite");
  return clampScore(base + contributions.reduce((sum, item) => sum + item, 0));
}

export function isStale(observedAt: Date | null, now: Date, maxAgeMs: number): boolean {
  if (!observedAt || !Number.isFinite(maxAgeMs) || maxAgeMs < 0) return true;
  return now.getTime() - observedAt.getTime() > maxAgeMs;
}
