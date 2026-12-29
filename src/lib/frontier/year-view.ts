// What the Forecast page says about one year, for the year slider: which forecasts should be true by then, where
// each sourced trend sits (measured up to its last observation, projected after it), and what other people expect
// that year. Computed here, not in the component, so every number is reproducible and tested.
import {FORECASTS,type Forecast} from "./forecasts";
import {OUTSIDE_FORECASTS,type OutsideForecast} from "./outside-forecasts";
import {TREND_SERIES,timelineCrossings} from "./trend-data";
import {fitSeries,formatValue,PROJECT_TO} from "./trend-chart";
import {trendFreshness} from "./trend-freshness";
import {band,decimalYear,predict} from "./trends";
import {filterRecords,latestRecords} from "./records";
import {FORECAST_START,MAINSTREAM_MARKER} from "./timeline";

export const SLIDER_FIRST = FORECAST_START;
export const SLIDER_LAST = PROJECT_TO;

export interface YearTrend {
  key: string;
  title: string;
  /** "measured" when the year is not past the last observation; then value is the latest observation in that year. */
  kind: "measured" | "projected";
  value: string;
  /** For a measurement: the year it was taken, when that is earlier than the year shown. */
  asOf: number | null;
  /** 95% band of the fitted line, for projections. */
  range: string | null;
  stale: boolean;
}

export interface YearView {
  year: number;
  /** Forecasts whose horizon is this year or earlier. */
  dueBy: Pick<Forecast, "id" | "claim" | "horizon" | "confidence">[];
  /** Forecasts whose horizon is exactly this year. */
  dueThisYear: number;
  trends: YearTrend[];
  crossings: {label: string; detail: string; href: string}[];
  outside: Pick<OutsideForecast, "by" | "what" | "who" | "kind" | "terms">[];
  /** Verified incidents that happened this year, newest first. */
  incidents: {id: string; title: string; occurred: string}[];
  /** Dated, cited events that year, such as ChatGPT's launch. */
  milestones: {date: string; label: string; what: string; source: {name: string; url: string}}[];
}

/** Value at mid-year for projections; the latest measurement for years already observed. */
function trendAt(year: number, nowMs: number): YearTrend[] {
  return TREND_SERIES.map((series) => {
    const used = series.observations.filter((o) => !o.excluded);
    const lastObserved = Math.max(...used.map((o) => decimalYear(o.date)));
    const stale = trendFreshness(series, nowMs).status === "stale";
    if (year <= Math.floor(lastObserved)) {
      const inYear = used.filter((o) => Math.floor(decimalYear(o.date)) <= year).at(-1);
      if (inYear) {
        const taken = Math.floor(decimalYear(inYear.date));
        return {key: series.key, title: series.title, kind: "measured" as const, value: formatValue(series.unit, inYear.value), asOf: taken < year ? taken : null, range: null, stale};
      }
    }
    const fit = fitSeries(series);
    const at = year + 0.5;
    // Not clamped: the series ceiling is a drawing limit for the chart axis, not a cap on the trend.
    const {low, high} = band(fit, at);
    return {key: series.key, title: series.title, kind: "projected" as const, value: formatValue(series.unit, predict(fit, at)), asOf: null,
      range: `${formatValue(series.unit, low)} to ${formatValue(series.unit, high)}`, stale};
  });
}

export function yearViews(nowMs: number): YearView[] {
  const crossings = timelineCrossings(nowMs);
  const verified = filterRecords(latestRecords(), {status: "verified"});
  const views: YearView[] = [];
  for (let year = SLIDER_FIRST; year <= SLIDER_LAST; year++) {
    views.push({
      year,
      dueBy: FORECASTS.filter((f) => f.horizon <= year).toSorted((a, b) => a.horizon - b.horizon || a.id.localeCompare(b.id)).map(({id, claim, horizon, confidence}) => ({id, claim, horizon, confidence})),
      dueThisYear: FORECASTS.filter((f) => f.horizon === year).length,
      trends: trendAt(year, nowMs),
      crossings: crossings.filter((c) => Math.floor(c.year) === year).map(({label, detail, href}) => ({label, detail, href})),
      outside: OUTSIDE_FORECASTS.filter((o) => o.year === year).map(({by, what, who, kind, terms}) => ({by, what, who, kind, terms})),
      incidents: verified.map((r) => r.record).filter((r) => r.occurred_at.startsWith(String(year))).toSorted((a, b) => b.occurred_at.localeCompare(a.occurred_at))
        .map((r) => ({id: r.id, title: r.title, occurred: r.occurred_at})),
      milestones: MAINSTREAM_MARKER.date.startsWith(String(year)) ? [{date: MAINSTREAM_MARKER.date, label: MAINSTREAM_MARKER.label, what: MAINSTREAM_MARKER.what, source: MAINSTREAM_MARKER.source}] : [],
    });
  }
  return views;
}
