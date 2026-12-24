// Trend extrapolation for the 2045 forecast. Pure functions only: every projected value on the site is
// reproducible from the sourced observations and the fits below. Two models:
//   exponential: ordinary least squares on log10(value) against time (constant doubling time)
//   logistic:    least squares on the logit of a share with a fixed ceiling (S-curve toward saturation)
// Projections are "if the fitted trend held" scenarios, never observations.

export interface Observation {
  /** What was measured, e.g. a model name or a year. */
  label: string;
  /** When it was measured or released, as YYYY or YYYY-MM. */
  date: string;
  value: number;
}

/** A date as a decimal year: YYYY means mid-year, YYYY-MM means the middle of that month. */
export function decimalYear(date: string): number {
  const match = /^(\d{4})(?:-(\d{2}))?$/.exec(date);
  if (!match) throw new Error(`Invalid trend date: ${date}`);
  const year = Number(match[1]);
  if (match[2] === undefined) return year + 0.5;
  const month = Number(match[2]);
  if (month < 1 || month > 12) throw new Error(`Invalid month in trend date: ${date}`);
  return year + (month - 0.5) / 12;
}

interface LinearFit { slope: number; intercept: number; r2: number; n: number; meanX: number; sxx: number; residualSd: number }

function linearFit(xs: readonly number[], ys: readonly number[]): LinearFit {
  const n = xs.length;
  if (n < 3 || n !== ys.length) throw new Error("A trend needs at least three observations");
  const meanX = xs.reduce((sum, x) => sum + x, 0) / n;
  const meanY = ys.reduce((sum, y) => sum + y, 0) / n;
  let sxx = 0, sxy = 0, syy = 0;
  for (let i = 0; i < n; i++) {
    sxx += (xs[i] - meanX) ** 2;
    sxy += (xs[i] - meanX) * (ys[i] - meanY);
    syy += (ys[i] - meanY) ** 2;
  }
  if (sxx === 0) throw new Error("Observations must span more than one date");
  const slope = sxy / sxx;
  const intercept = meanY - slope * meanX;
  const sse = ys.reduce((sum, y, i) => sum + (y - (intercept + slope * xs[i])) ** 2, 0);
  return { slope, intercept, r2: syy === 0 ? 1 : 1 - sse / syy, n, meanX, sxx, residualSd: Math.sqrt(sse / (n - 2)) };
}

export interface ExponentialFit extends LinearFit {
  kind: "exponential";
  /** Years for the fitted value to double. */
  doublingYears: number;
  /** Multiplication per year. */
  annualFactor: number;
}

export function fitExponential(observations: readonly Observation[]): ExponentialFit {
  if (observations.some((o) => !(o.value > 0))) throw new Error("Exponential fits need positive values");
  const fit = linearFit(observations.map((o) => decimalYear(o.date)), observations.map((o) => Math.log10(o.value)));
  if (fit.slope <= 0) throw new Error("Exponential fit is not growing");
  return { ...fit, kind: "exponential", doublingYears: Math.log10(2) / fit.slope, annualFactor: 10 ** fit.slope };
}

export interface LogisticFit extends LinearFit {
  kind: "logistic";
  /** The fixed ceiling the share approaches, e.g. 100 for percentages. */
  ceiling: number;
}

/** Fits an S-curve to shares strictly between 0 and the ceiling. */
export function fitLogistic(observations: readonly Observation[], ceiling = 100): LogisticFit {
  if (observations.some((o) => !(o.value > 0 && o.value < ceiling))) throw new Error("Logistic fits need shares strictly inside (0, ceiling)");
  const fit = linearFit(observations.map((o) => decimalYear(o.date)), observations.map((o) => Math.log(o.value / (ceiling - o.value))));
  return { ...fit, kind: "logistic", ceiling };
}

export type TrendFit = ExponentialFit | LogisticFit;

/** Two-sided 95% Student t critical values by degrees of freedom; 1.96 beyond the table. */
const T95 = [NaN, 12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.16, 2.145, 2.131, 2.12, 2.11, 2.101, 2.093, 2.086];
export function tCritical95(df: number): number {
  return T95[df] ?? 1.96;
}

function fromLinear(fit: TrendFit, y: number): number {
  return fit.kind === "exponential" ? 10 ** y : fit.ceiling / (1 + Math.exp(-y));
}

/** The fitted trend's value at a decimal year. */
export function predict(fit: TrendFit, year: number): number {
  return fromLinear(fit, fit.intercept + fit.slope * year);
}

/** 95% confidence band for the fitted trend line (not for individual observations), assuming the trend holds. */
export function band(fit: TrendFit, year: number): { low: number; high: number } {
  const center = fit.intercept + fit.slope * year;
  const half = tCritical95(fit.n - 2) * fit.residualSd * Math.sqrt(1 / fit.n + (year - fit.meanX) ** 2 / fit.sxx);
  return { low: fromLinear(fit, center - half), high: fromLinear(fit, center + half) };
}

/** The decimal year at which the fitted trend reaches a value, or null if it never does. */
export function crossingYear(fit: TrendFit, value: number): number | null {
  let y: number;
  if (fit.kind === "exponential") {
    if (!(value > 0)) return null;
    y = Math.log10(value);
  } else {
    if (!(value > 0 && value < fit.ceiling)) return null;
    y = Math.log(value / (fit.ceiling - value));
  }
  if (fit.slope === 0) return null;
  return (y - fit.intercept) / fit.slope;
}

/** Evenly spaced samples of the trend and its band, for drawing. */
export function sampleTrend(fit: TrendFit, from: number, to: number, steps = 48) {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const year = from + ((to - from) * i) / steps;
    return { year, value: predict(fit, year), ...band(fit, year) };
  });
}
