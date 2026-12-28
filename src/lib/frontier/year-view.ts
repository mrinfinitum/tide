// What the Forecast page says about one year, for the year slider: which forecasts should be true by then, where
// each sourced trend sits (measured up to its last observation, projected after it), and what other people expect
// that year. Computed here, not in the component, so every number is reproducible and tested.
import {FORECASTS,type Forecast} from "./forecasts";
import {OUTSIDE_FORECASTS,type OutsideForecast} from "./outside-forecasts";
import {TREND_SERIES,timelineCrossings} from "./trend-data";
import {fitSeries,formatValue,PROJECT_TO} from "./trend-chart";
import {trendFreshness} from "./trend-freshness";
import {band,decimalYear,predict} from "./trends";

export const SLIDER_FIRST = 2026;
export const SLIDER_LAST = PROJECT_TO;

export interface YearTrend {
  key: string;
  title: string;
  /** "measured" when the year is not past the last observation; then value is the latest observation in that year. */
  kind: "measured" | "projected";
  value: string;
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
}

/** Value at mid-year for projections; the latest measurement for years already observed. */
function trendAt(year: number, nowMs: number): YearTrend[] {
  return TREND_SERIES.map((series) => {
    const used = series.observations.filter((o) => !o.excluded);
    const lastObserved = Math.max(...used.map((o) => decimalYear(o.date)));
    const stale = trendFreshness(series, nowMs).status === "stale";
    if (year <= Math.floor(lastObserved)) {
      const inYear = used.filter((o) => Math.floor(decimalYear(o.date)) <= year).at(-1);
      if (inYear) return {key: series.key, title: series.title, kind: "measured" as const, value: formatValue(series.unit, inYear.value), range: null, stale};
    }
    const fit = fitSeries(series);
    const at = year + 0.5;
    // Not clamped: the series ceiling is a drawing limit for the chart axis, not a cap on the trend.
    const {low, high} = band(fit, at);
    return {key: series.key, title: series.title, kind: "projected" as const, value: formatValue(series.unit, predict(fit, at)),
      range: `${formatValue(series.unit, low)} to ${formatValue(series.unit, high)}`, stale};
  });
}

export function yearViews(nowMs: number): YearView[] {
  const crossings = timelineCrossings(nowMs);
  const views: YearView[] = [];
  for (let year = SLIDER_FIRST; year <= SLIDER_LAST; year++) {
    views.push({
      year,
      dueBy: FORECASTS.filter((f) => f.horizon <= year).toSorted((a, b) => a.horizon - b.horizon || a.id.localeCompare(b.id)).map(({id, claim, horizon, confidence}) => ({id, claim, horizon, confidence})),
      dueThisYear: FORECASTS.filter((f) => f.horizon === year).length,
      trends: trendAt(year, nowMs),
      crossings: crossings.filter((c) => Math.floor(c.year) === year).map(({label, detail, href}) => ({label, detail, href})),
      outside: OUTSIDE_FORECASTS.filter((o) => o.year === year).map(({by, what, who, kind, terms}) => ({by, what, who, kind, terms})),
    });
  }
  return views;
}
