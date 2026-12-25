// The visitor's own order for tracker cards, one list per group, kept in a first-party cookie.
// Format: group:slug.slug.slug|group:slug.slug   (slugs are lowercase letters, digits and hyphens)

export const TRACKER_ORDER_COOKIE = "fd-tracker";

export type TrackerOrder = Record<string, string[]>;

const SLUG = /^[a-z0-9-]+$/;

/** Reads the cookie, keeping only known groups and the slugs that belong to each. Anything else is dropped. */
export function parseTrackerOrder(value: string | undefined, known: Readonly<Record<string, readonly string[]>>): TrackerOrder {
  const order: TrackerOrder = {};
  if (!value) return order;
  for (const part of value.split("|")) {
    const [group, list = ""] = part.split(":");
    const allowed = known[group];
    if (!allowed || order[group]) continue;
    const seen = new Set<string>();
    order[group] = list.split(".").filter((slug) => SLUG.test(slug) && allowed.includes(slug) && !seen.has(slug) && seen.add(slug));
  }
  return order;
}

export function serializeTrackerOrder(order: Readonly<TrackerOrder>): string {
  return Object.entries(order).filter(([, slugs]) => slugs.length).map(([group, slugs]) => `${group}:${slugs.join(".")}`).join("|");
}

/** Sorts items by the saved list; names not in it (new, or never moved) keep their default order after the saved ones. */
export function applyOrder<T>(items: readonly T[], saved: readonly string[] | undefined, key: (item: T) => string): T[] {
  if (!saved?.length) return [...items];
  const rank = new Map(saved.map((slug, index) => [slug, index]));
  return items.map((item, index) => ({item, index, rank: rank.get(key(item)) ?? Infinity}))
    .sort((a, b) => a.rank - b.rank || a.index - b.index).map(({item}) => item);
}

/** Moves one id to the position another currently holds. */
export function moveBefore(list: readonly string[], id: string, overId: string): string[] {
  const from = list.indexOf(id), to = list.indexOf(overId);
  if (from < 0 || to < 0 || from === to) return [...list];
  const next = list.filter((entry) => entry !== id);
  next.splice(to, 0, id);
  return next;
}

/** Moves one id by a step (−1 earlier, +1 later), clamped to the list. */
export function moveBy(list: readonly string[], id: string, step: number): string[] {
  const from = list.indexOf(id);
  if (from < 0) return [...list];
  const next = list.filter((entry) => entry !== id);
  next.splice(Math.max(0, Math.min(next.length, from + step)), 0, id);
  return next;
}

/** Replaces one group's list in a raw cookie value without needing to know every slug (for the browser). */
export function withGroupOrder(value: string | undefined, group: string, slugs: readonly string[] | null): string {
  const parts = (value ?? "").split("|").filter((part) => part && part.split(":")[0] !== group);
  if (slugs?.length) parts.push(`${group}:${slugs.join(".")}`);
  return parts.join("|");
}
