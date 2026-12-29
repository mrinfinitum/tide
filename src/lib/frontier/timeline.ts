// Layout data for the 2022–2045 timeline on the forecast page. Lanes are the forecast chapters; each holds
// the dated signals behind that chapter (verified, already shipped) and its forecasts (predictions).
import {FORECAST_THEMES,FORECASTS,SIGNALS,type Forecast,type ForecastTheme,type Signal} from "./forecasts";
import {decimalYear} from "./trends";

export const TIMELINE_START = 2025;
export const TIMELINE_END = 2045;
/** The forecast page's timeline and year slider reach back to the year AI went mainstream. The home page keeps 2025. */
export const FORECAST_START = 2022;

/** The marker the forecast page starts from, cited to the maker's own announcement. */
export const MAINSTREAM_MARKER = {
  date: "2022-11-30",
  label: "ChatGPT launches",
  what: "OpenAI releases ChatGPT to the public, and AI goes mainstream.",
  source: {name: "OpenAI, Introducing ChatGPT", url: "https://openai.com/index/chatgpt/", publishedAt: "2022-11-30"},
} as const;

export const TIMELINE_ERAS = [
  {label: "Since ChatGPT", from: 2022, to: 2025},
  {label: "Baseline", from: 2025, to: 2027},
  {label: "Delegation", from: 2027, to: 2031},
  {label: "Contracts", from: 2031, to: 2036},
  {label: "Horizon", from: 2036, to: 2045},
] as const;

/** Short names for signals, for labels too small for a full title. */
export const SIGNAL_SHORT: Record<string, string> = {
  mcp: "MCP", a2a: "A2A", llmstxt: "llms.txt", genie: "Genie 3", paypercrawl: "Pay per crawl", x402: "x402", genius: "GENIUS Act",
  vc2: "VC 2.0", did: "DIDs", solid: "Solid pods", c2pa: "C2PA", pqc: "PQC standards", nistdeepfake: "NIST deepfake forensics",
};

/** Which chapter each signal mainly supports. */
export const SIGNAL_LANE: Record<string, ForecastTheme> = {
  mcp: "delegation", a2a: "delegation", llmstxt: "delegation", genie: "delegation",
  vc2: "identity", did: "identity", solid: "identity", c2pa: "identity", pqc: "identity",
  paypercrawl: "infrastructure", x402: "infrastructure", genius: "infrastructure",
  nistdeepfake: "breakage",
};

/** Percent position of a decimal year along the track, clamped to its ends. */
export function trackPercent(year: number, start: number = TIMELINE_START): number {
  const pct = ((year - start) / (TIMELINE_END - start)) * 100;
  return Math.min(100, Math.max(0, pct));
}

/** Verified incidents on the forecast timeline: those since its start, placed by the month they happened. */
export function incidentMarks(records: readonly {id: string; title: string; occurred_at: string}[]): {id: string; title: string; year: number}[] {
  return records.filter((r) => Number(r.occurred_at.slice(0, 4)) >= FORECAST_START)
    .map((r) => ({id: r.id, title: r.title, year: decimalYear(r.occurred_at.slice(0, 7))}))
    .toSorted((a, b) => a.year - b.year);
}

/** The publication date of a signal as a decimal year, or null when only a year is known. */
function signalYear(signal: Signal): number | null {
  return /^\d{4}-\d{2}$/.test(signal.published) ? decimalYear(signal.published) : null;
}

export interface TimelineLane {
  key: ForecastTheme;
  number: string;
  title: string;
  signals: {signal: Signal; short: string; year: number | null; beforeTrack: boolean}[];
  forecasts: Forecast[];
}

export function timelineLanes(forecasts: readonly Forecast[] = FORECASTS): TimelineLane[] {
  return FORECAST_THEMES.map((theme) => ({
    key: theme.key,
    number: theme.number,
    title: theme.title,
    signals: SIGNALS.filter((signal) => SIGNAL_LANE[signal.key] === theme.key)
      .map((signal) => {
        const year = signalYear(signal);
        return {signal, short: SIGNAL_SHORT[signal.key] ?? signal.title, year, beforeTrack: year !== null && year < FORECAST_START};
      })
      .sort((a, b) => (a.year ?? Infinity) - (b.year ?? Infinity)),
    forecasts: forecasts.filter((forecast) => forecast.theme === theme.key).toSorted((a, b) => a.horizon - b.horizon || a.id.localeCompare(b.id)),
  }));
}

/** A moment as a decimal year (UTC). The page passes the request time, so "now" on the track is always current. */
export function decimalYearAt(ms: number): number {
  const date = new Date(ms);
  const year = date.getUTCFullYear();
  const start = Date.UTC(year, 0, 1), end = Date.UTC(year + 1, 0, 1);
  return year + (ms - start) / (end - start);
}

/** The current moment as a decimal year, for server rendering (pages here render per request). */
export function currentDecimalYear(): number {
  return decimalYearAt(Date.now());
}

/** The request time in milliseconds, read here so components stay pure. */
export function currentTimeMs(): number {
  return Date.now();
}
