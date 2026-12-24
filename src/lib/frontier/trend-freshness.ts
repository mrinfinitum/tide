// Freshness of a trend chart's data. Each series says how often its sources publish new figures; from
// that and the oldest retrieval time we work out when the chart is due for a check and whether that
// date has passed, so a chart never quietly shows old data as current (AGENTS.md rule 13).
import type {TrendSeries} from "./trend-chart";

export type TrendCadence =
  /** The source adds data continuously; check it every `days` days. */
  | {kind: "rolling"; days: number; note: string}
  /** The source publishes once a year, around `month` (1–12); check `graceDays` after that month starts. */
  | {kind: "annual"; month: number; graceDays: number; note: string};

export interface TrendFreshness {
  status: "current" | "stale";
  /** The oldest retrieval time among the series' sources, as ISO 8601. */
  retrievedAt: string;
  /** When the series is due for a check, as an ISO date (YYYY-MM-DD). */
  dueAt: string;
  /** Whole days since the check fell due; 0 while current. */
  daysOverdue: number;
  /** Short line for the chart: "Data as of 24 Dec 2026". */
  label: string;
  /** What the status means, in plain words. */
  detail: string;
}

const DAY = 86_400_000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatDay(ms: number): string {
  const date = new Date(ms);
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

function parseTime(value: string, what: string): number {
  const ms = Date.parse(value);
  if (Number.isNaN(ms)) throw new Error(`Invalid ${what}: ${value}`);
  return ms;
}

/** When data retrieved at `retrievedMs` is due for a check under `cadence`. */
export function dueTime(cadence: TrendCadence, retrievedMs: number): number {
  if (cadence.kind === "rolling") {
    if (!(cadence.days > 0)) throw new Error("A rolling cadence needs a positive number of days");
    return retrievedMs + cadence.days * DAY;
  }
  if (!Number.isInteger(cadence.month) || cadence.month < 1 || cadence.month > 12) throw new Error(`Invalid release month: ${cadence.month}`);
  if (!(cadence.graceDays >= 0)) throw new Error("Grace days cannot be negative");
  const year = new Date(retrievedMs).getUTCFullYear();
  const due = (y: number) => Date.UTC(y, cadence.month - 1, 1) + cadence.graceDays * DAY;
  return due(year) > retrievedMs ? due(year) : due(year + 1);
}

export function trendFreshness(series: Pick<TrendSeries, "sources" | "cadence">, nowMs: number): TrendFreshness {
  if (series.sources.length === 0) throw new Error("A trend series needs at least one source");
  const retrievedMs = Math.min(...series.sources.map((s) => parseTime(s.retrieved_at, "retrieval time")));
  const dueMs = dueTime(series.cadence, retrievedMs);
  const stale = nowMs >= dueMs;
  const label = `Data as of ${formatDay(retrievedMs)}`;
  // The publisher of the most recently published source is the one expected to publish next.
  const publisher = [...series.sources].sort((a, b) => b.published.localeCompare(a.published))[0].publisher;
  return {
    status: stale ? "stale" : "current",
    retrievedAt: new Date(retrievedMs).toISOString(),
    dueAt: new Date(dueMs).toISOString().slice(0, 10),
    daysOverdue: stale ? Math.floor((nowMs - dueMs) / DAY) : 0,
    label,
    detail: stale
      ? `A check was due ${formatDay(dueMs)}. ${publisher} has likely published newer figures that this chart and its projection do not include.`
      : `Next check due ${formatDay(dueMs)}. ${series.cadence.note}`,
  };
}
