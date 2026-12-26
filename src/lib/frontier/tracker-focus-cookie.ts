// The Tracker tile focus cookie, kept apart from the entity data so browser code can write it cheaply. Pages
// always read it back through parseTrackerFocus, which drops anything unknown.

export const TRACKER_FOCUS_COOKIE="fd-tracker-focus";
export const MAX_FOCUS=24;

/** "@group" for a whole group, a bare slug for a single name; "" means everything. */
export function focusCookieValue(focus:{groups:readonly string[];slugs:readonly string[]}):string{
  return [...focus.groups.map((key)=>`@${key}`),...focus.slugs].slice(0,MAX_FOCUS).join(".");
}
