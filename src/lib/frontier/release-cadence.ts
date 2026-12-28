// When a model line's next release would land if its recent pace held. Pure arithmetic on sourced release dates:
// the next date is the last release plus the median of the recent gaps between releases, and the range runs from
// the shortest to the longest of those gaps. A pattern, not a prediction anyone has made, and never an announcement.

const DAY_MS = 86_400_000;
/** How many of the most recent gaps set the pace. Older gaps describe a slower era of releases. */
export const RECENT_GAPS = 6;
/** Launches this close to the one before (a Sonnet the week after its Opus) count as one release event, dated by
 *  its first launch, so a same-week pair does not read as a six-day release cycle. */
export const SAME_EVENT_DAYS = 7;

export interface Release { name: string; date: string }
export interface ReleaseEvent { date: string; names: string[] }

export interface CadenceEstimate {
  last: ReleaseEvent;
  events: number;
  /** Days between consecutive releases, oldest first, of the gaps used. */
  gaps: number[];
  medianGap: number;
  expected: string;
  earliest: string;
  latest: string;
  /** Today is past the latest date in the range: the pattern has already been broken. */
  overdue: boolean;
  /** Today is past the expected date but inside the range. */
  due: boolean;
}

const toDay = (iso: string) => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`);
const fromDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

/** Releases sorted by date and grouped into events: a launch within SAME_EVENT_DAYS of an event's first launch joins it. */
export function releaseEvents(releases: readonly Release[]): ReleaseEvent[] {
  const events: ReleaseEvent[] = [];
  for (const release of [...releases].sort((a, b) => toDay(a.date) - toDay(b.date))) {
    const current = events[events.length - 1];
    if (current && toDay(release.date) - toDay(current.date) <= SAME_EVENT_DAYS * DAY_MS) current.names.push(release.name);
    else events.push({date: release.date.slice(0, 10), names: [release.name]});
  }
  return events;
}

/** Needs at least three release events (two gaps); fewer is not a pattern. */
export function cadenceEstimate(releases: readonly Release[], now: Date, recent = RECENT_GAPS): CadenceEstimate | null {
  const events = releaseEvents(releases);
  if (events.length < 3) return null;
  const allGaps = events.slice(1).map((event, index) => Math.round((toDay(event.date) - toDay(events[index].date)) / DAY_MS));
  const gaps = allGaps.slice(-recent);
  const last = events[events.length - 1];
  const lastMs = toDay(last.date);
  const medianGap = median(gaps);
  const expectedMs = lastMs + medianGap * DAY_MS;
  const latestMs = lastMs + Math.max(...gaps) * DAY_MS;
  const today = toDay(now.toISOString());
  return {
    last, events: events.length, gaps, medianGap,
    expected: fromDay(expectedMs),
    earliest: fromDay(lastMs + Math.min(...gaps) * DAY_MS),
    latest: fromDay(latestMs),
    overdue: today > latestMs,
    due: today > expectedMs && today <= latestMs,
  };
}
