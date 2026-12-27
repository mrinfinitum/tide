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

export interface TimeLeft {
  /** Whole calendar years (UTC), then the days, hours, minutes and seconds after them. All 0 once the target has passed. */
  years: number; days: number; hours: number; minutes: number; seconds: number;
  done: boolean;
}

/** Time left until `targetMs`, counted the way a calendar does: whole UTC years first (so a leap day falls in the
 *  days), then the remainder in days, hours, minutes and seconds, rounded down to the second. */
export function timeUntil(targetMs: number, nowMs: number): TimeLeft {
  if (nowMs >= targetMs) return {years: 0, days: 0, hours: 0, minutes: 0, seconds: 0, done: true};
  const now = new Date(nowMs);
  const addYears = (n: number) => Date.UTC(now.getUTCFullYear() + n, now.getUTCMonth(), now.getUTCDate(), now.getUTCHours(), now.getUTCMinutes(), now.getUTCSeconds(), now.getUTCMilliseconds());
  let years = Math.max(0, new Date(targetMs).getUTCFullYear() - now.getUTCFullYear());
  while (years > 0 && addYears(years) > targetMs) years--;
  let rest = Math.floor((targetMs - addYears(years)) / 1000);
  const days = Math.floor(rest / 86_400); rest -= days * 86_400;
  const hours = Math.floor(rest / 3600); rest -= hours * 3600;
  const minutes = Math.floor(rest / 60);
  return {years, days, hours, minutes, seconds: rest - minutes * 60, done: false};
}
