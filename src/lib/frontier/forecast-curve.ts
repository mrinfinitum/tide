// Geometry for the small "Forecast to 2045" card chart. Time runs left to right in proportion, from now
// to 2045, so each horizon's dot and its year label share one x position. The curve is illustrative (an
// S-shaped drift), not data: the dots are placed on it by evaluating the same function that draws it.

export const CURVE_VIEW = {width: 200, height: 112, padX: 16, base: 102, top: 12} as const;

export type CurvePoint = {year: number; x: number; y: number; xPercent: number};

function logistic(year: number): number {
  return 1 / (1 + Math.exp(-0.38 * (year - 2034)));
}

export function forecastCurve(nowYear: number, horizons: readonly number[], end = 2045, samples = 48) {
  if (!(nowYear < end)) throw new Error("The current year must be before the end of the forecast.");
  const {width, padX, base, top} = CURVE_VIEW;
  const lo = logistic(nowYear), hi = logistic(end);
  const point = (year: number): CurvePoint => {
    const t = (year - nowYear) / (end - nowYear);
    const x = padX + t * (width - 2 * padX);
    const y = base - ((logistic(year) - lo) / (hi - lo)) * (base - top);
    return {year, x: round(x), y: round(y), xPercent: round((x / width) * 100)};
  };
  const path = Array.from({length: samples + 1}, (_, i) => point(nowYear + ((end - nowYear) * i) / samples))
    .map((p, i) => `${i === 0 ? "M" : "L"}${p.x} ${p.y}`).join("");
  return {now: point(nowYear), dots: horizons.filter((h) => h > nowYear && h <= end).map(point), path};
}

const round = (value: number) => Math.round(value * 100) / 100;
