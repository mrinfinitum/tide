// How far the present has moved toward each forecast horizon, for the "being written now" cards on /supporters.
// Plain calendar arithmetic from the forecasts' 2026 baseline: no estimate, no probability.

/** The forecasts start from the web as it stood at the start of 2026 (see forecasts.ts). */
export const FORECAST_BASELINE_YEAR = 2026;

export interface HorizonCountdown {
  horizon: number;
  /** Whole calendar years until the horizon year begins; 0 once it has. */
  yearsLeft: number;
  /** Share of the time from the baseline to the horizon that has passed, 0 to 1. */
  elapsed: number;
}

export function horizonCountdown(horizon: number, nowMs: number): HorizonCountdown {
  const start = Date.UTC(FORECAST_BASELINE_YEAR, 0, 1);
  const end = Date.UTC(horizon, 0, 1);
  const elapsed = end <= start ? 1 : Math.min(1, Math.max(0, (nowMs - start) / (end - start)));
  const yearsLeft = Math.max(0, horizon - new Date(nowMs).getUTCFullYear());
  return {horizon, yearsLeft, elapsed};
}
