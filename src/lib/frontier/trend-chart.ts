// Chart geometry for trend extrapolations. Turns a sourced series and its fit into pixel paths, ticks,
// threshold crossings and readable labels, so the React view only draws what this module computed.
import type {TrendCadence} from "./trend-freshness";
import {band,crossingYear,decimalYear,fitExponential,fitLogistic,predict,type Observation,type TrendFit} from "./trends";

export type TrendUnit = "minutes" | "flop" | "percent";

export interface TrendThreshold { value: number; label: string }

export interface SourcedObservation extends Observation {
  /** Index into the series' sources. */
  source: number;
  /** Shown on the chart but left out of the fit, with the reason. */
  excluded?: string;
}

export interface TrendSource {
  title: string;
  publisher: string;
  uri: string;
  published: string;
  retrieved_at: string;
  /** SHA-256 of the response body retrieved, as for forecast signals. */
  content_hash: string;
}

export interface TrendSeries {
  key: string;
  title: string;
  /** The question the chart answers, in plain words. */
  question: string;
  unit: TrendUnit;
  model: "exponential" | "logistic";
  observations: readonly SourcedObservation[];
  sources: readonly TrendSource[];
  thresholds: readonly TrendThreshold[];
  /** The top of the value axis for the data. When the projection to 2045 passes it, the axis grows to fit. */
  ceiling: number;
  /** The bottom of the value axis. */
  floor: number;
  /** What the extrapolation cannot know. */
  caveat: string;
  /** How often the sources publish new figures, which sets when the chart is stale. */
  cadence: TrendCadence;
  /** A faster or slower recent pace that the source itself reports, shown beside the fitted rate. `source` indexes `sources`. */
  recentPace?: {text: string; source: number};
}

export const PROJECT_TO = 2045;

const SUPERSCRIPT: Record<string, string> = {"-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹"};
const superscript = (n: number) => String(n).split("").map((c) => SUPERSCRIPT[c] ?? c).join("");
const sig = (n: number, digits = 2) => Number(n.toPrecision(digits)).toLocaleString("en-US");

export function formatValue(unit: TrendUnit, value: number): string {
  if (unit === "percent") return `${value < 10 ? sig(value, 2) : Math.round(value)}%`;
  if (unit === "flop") {
    const exponent = Math.floor(Math.log10(value));
    const mantissa = value / 10 ** exponent;
    return `${mantissa.toFixed(1).replace(/\.0$/, "")}×10${superscript(exponent)} FLOP`;
  }
  if (value < 1) return `${sig(value * 60)} sec`;
  if (value < 60) return `${sig(value)} min`;
  const hours = value / 60;
  if (hours < 10) return `${sig(hours)} hours`;
  if (hours < 1e6) return `${Math.round(hours).toLocaleString("en-US")} hours`;
  const [scale, word] = hours >= 1e12 ? [1e12, "trillion"] : hours >= 1e9 ? [1e9, "billion"] : [1e6, "million"];
  return hours / scale >= 1000 ? `${superscriptPower(hours)} hours` : `${sig(hours / scale)} ${word} hours`;
}

function superscriptPower(value: number) {
  const exponent = Math.floor(Math.log10(value));
  return `${(value / 10 ** exponent).toFixed(1).replace(/\.0$/, "")}×10${superscript(exponent)}`;
}

/** Short axis tick labels. */
export function formatTick(unit: TrendUnit, value: number): string {
  if (unit === "percent") return `${Math.round(value)}%`;
  if (unit === "flop") return `10${superscript(Math.round(Math.log10(value)))}`;
  if (value < 1) return `${sig(value * 60)} sec`;
  if (value < 60) return `${sig(value)} min`;
  const hours = value / 60;
  if (hours < 1000) return `${sig(hours)} ${hours === 1 ? "hr" : "hrs"}`;
  // Large spans as compact hour counts: 1k hrs, 1M hrs, 1B hrs, 1T hrs.
  const [scale, suffix] = hours < 1e6 ? [1e3, "k"] : hours < 1e9 ? [1e6, "M"] : hours < 1e12 ? [1e9, "B"] : [1e12, "T"];
  return `${sig(hours / scale)}${suffix} hrs`;
}

/** Gridlines for a time axis in minutes: a second, a minute, an hour, then each thousandfold step in hours, so every
 *  label is a round amount of time instead of a power of ten in minutes (1.7 hours, 1,667 hours). */
export const TIME_TICKS_MINUTES: readonly number[] = [1 / 60, 1, 60, 60e3, 60e6, 60e9, 60e12];

export function fitSeries(series: TrendSeries): TrendFit {
  const fitted = series.observations.filter((o) => !o.excluded);
  return series.model === "exponential" ? fitExponential(fitted) : fitLogistic(fitted);
}

export interface ChartPoint { x: number; y: number; year: number; label: string; value: string; source: number; excluded: string | null }
export interface ChartSample { x: number; year: number; y: number | null; value: string | null; band: string | null; projected: boolean }

export interface TrendChart {
  width: number; height: number;
  plot: {left: number; right: number; top: number; bottom: number};
  xTicks: {x: number; label: string}[];
  yTicks: {y: number; label: string}[];
  points: ChartPoint[];
  fitPath: string;
  projectionPath: string;
  bandPath: string;
  nowX: number;
  thresholds: {y: number; label: string; value: string; crossing: number | null; crossingX: number | null}[];
  /** When the projection leaves the top of the chart, or null if it stays on it. */
  exitsAt: number | null;
  exitX: number | null;
  samples: ChartSample[];
  fit: TrendFit;
  summary: string;
  /** The fitted trend's value in 2045, formatted, whether or not it is on the chart. */
  at2045: string;
  /** Where the projection ends at 2045, for its label; null if it leaves the chart. */
  endY: number | null;
  /** True when the 2045 projection is far beyond anything measured, so the axis was stretched to show it. */
  beyondData: boolean;
  /** Short growth label, e.g. "×2 every 7 months". */
  rate: string;
}

/** Widths each trend chart is drawn at. The view shows the one closest to its container, so text and lines stay near their designed size instead of being stretched. */
export const TREND_CHART_WIDTHS = [360, 560, 760, 1000, 1280, 1640] as const;

/** One chart per width in TREND_CHART_WIDTHS; height is chosen per width. */
export function buildTrendCharts(series: TrendSeries, opts: {now: number; height: (width: number) => number}): TrendChart[] {
  return TREND_CHART_WIDTHS.map((width) => buildTrendChart(series, {now: opts.now, width, height: Math.round(opts.height(width))}));
}

export function buildTrendChart(series: TrendSeries, opts: {width?: number; height?: number; now: number}): TrendChart {
  const width = opts.width ?? 640, height = opts.height ?? 340;
  const plot = {left: 52, right: width - 16, top: 16, bottom: height - 30};
  const fit = fitSeries(series);
  const years = series.observations.filter((o) => !o.excluded).map((o) => decimalYear(o.date));
  const firstObserved = Math.min(...years), lastObserved = Math.max(...years);
  const start = Math.floor(Math.min(...series.observations.map((o) => decimalYear(o.date))));
  const log = series.unit !== "percent";
  // The axis reaches the projection's 2045 value (rounded up to a power of ten, with headroom), so the line is
  // drawn all the way rather than leaving the chart.
  const projected2045 = predict(fit, PROJECT_TO + 0.5);
  const beyondData = log && projected2045 > series.ceiling;
  const ceiling = beyondData ? 10 ** Math.ceil(Math.log10(projected2045 * 3)) : series.ceiling;
  const toY = (value: number) => {
    const [lo, hi] = log ? [Math.log10(series.floor), Math.log10(ceiling)] : [series.floor, ceiling];
    const v = log ? Math.log10(value) : value;
    return plot.bottom - ((v - lo) / (hi - lo)) * (plot.bottom - plot.top);
  };
  const toX = (year: number) => plot.left + ((year - start) / (PROJECT_TO - start)) * (plot.right - plot.left);
  const onChart = (value: number) => value <= ceiling && value >= series.floor;
  const clampY = (value: number) => toY(Math.min(ceiling, Math.max(series.floor, value)));
  const fmt = (n: number) => n.toFixed(1);

  const exitsAt = predict(fit, PROJECT_TO) > ceiling ? crossingYear(fit, ceiling) : null;
  const projectEnd = exitsAt !== null ? Math.max(lastObserved, Math.min(PROJECT_TO, exitsAt)) : PROJECT_TO;

  const line = (from: number, to: number, steps = 60) => Array.from({length: steps + 1}, (_, i) => from + ((to - from) * i) / steps)
    .map((year, i) => `${i ? "L" : "M"}${fmt(toX(year))},${fmt(clampY(predict(fit, year)))}`).join("");
  const bandYears = Array.from({length: 61}, (_, i) => lastObserved + ((projectEnd - lastObserved) * i) / 60);
  const bandPath = bandYears.length > 1 && projectEnd > lastObserved
    ? bandYears.map((year, i) => `${i ? "L" : "M"}${fmt(toX(year))},${fmt(clampY(band(fit, year).high))}`).join("")
      + bandYears.toReversed().map((year) => `L${fmt(toX(year))},${fmt(clampY(band(fit, year).low))}`).join("") + "Z"
    : "";

  const xTicks = [start, ...Array.from({length: 10}, (_, i) => Math.ceil(start / 5) * 5 + i * 5)].filter((year, i, all) => year <= PROJECT_TO && all.indexOf(year) === i && (year === start || year - start >= 3))
    .map((year) => ({x: toX(year), label: String(year)}));
  let yTicks: {y: number; label: string}[];
  if (log && series.unit === "minutes") {
    yTicks = TIME_TICKS_MINUTES.filter((value) => value >= series.floor && value <= ceiling).map((value) => ({y: toY(value), label: formatTick(series.unit, value)}));
  } else if (log) {
    const lo = Math.ceil(Math.log10(series.floor)), hi = Math.floor(Math.log10(ceiling));
    const step = Math.max(1, Math.ceil((hi - lo) / 6));
    yTicks = Array.from({length: Math.floor((hi - lo) / step) + 1}, (_, i) => 10 ** (lo + i * step)).map((value) => ({y: toY(value), label: formatTick(series.unit, value)}));
  } else {
    yTicks = [0, 25, 50, 75, 100].filter((v) => v >= series.floor && v <= ceiling).map((value) => ({y: toY(value), label: formatTick(series.unit, value)}));
  }

  const samples: ChartSample[] = [];
  for (let year = start; year <= PROJECT_TO; year++) {
    const mid = year + 0.5;
    const value = predict(fit, mid);
    const visible = onChart(value) && mid <= projectEnd;
    const b = band(fit, mid);
    samples.push({x: toX(mid), year, y: visible ? toY(value) : null, value: visible ? formatValue(series.unit, value) : null,
      band: visible && mid > lastObserved ? `${formatValue(series.unit, b.low)} – ${formatValue(series.unit, b.high)}` : null, projected: mid > lastObserved});
  }

  const thresholds = series.thresholds.map((threshold) => {
    const crossing = crossingYear(fit, threshold.value);
    const ahead = crossing !== null && crossing > lastObserved && crossing <= PROJECT_TO ? crossing : null;
    return {y: toY(threshold.value), label: threshold.label, value: formatValue(series.unit, threshold.value), crossing: ahead, crossingX: ahead === null ? null : toX(ahead)};
  });

  const rate = fit.kind === "exponential"
    ? fit.doublingYears < 2 ? `doubling every ${Math.round(fit.doublingYears * 12)} months` : `doubling every ${sig(fit.doublingYears)} years`
    : `S-curve toward ${fit.ceiling}%`;

  return {
    width, height, plot, xTicks, yTicks,
    points: series.observations.map((o) => ({x: toX(decimalYear(o.date)), y: toY(o.value), year: decimalYear(o.date), label: o.label, value: formatValue(series.unit, o.value), source: o.source, excluded: o.excluded ?? null})),
    fitPath: line(firstObserved, lastObserved),
    projectionPath: line(lastObserved, projectEnd),
    bandPath,
    nowX: toX(Math.min(PROJECT_TO, Math.max(start, opts.now))),
    thresholds, exitsAt, exitX: exitsAt === null ? null : toX(exitsAt), samples, fit,
    summary: `Fitted to ${series.observations.length > fit.n ? `${fit.n} of ${series.observations.length}` : fit.n} sourced points (${rate}, R² ${fit.r2.toFixed(2)}).`,
    at2045: formatValue(series.unit, projected2045),
    endY: exitsAt === null ? clampY(predict(fit, PROJECT_TO)) : null,
    beyondData,
    rate: rate.replace(/^doubling every/, "×2 every"),
  };
}
