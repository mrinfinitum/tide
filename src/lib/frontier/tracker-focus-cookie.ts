// The Tracker tile focus cookie, kept apart from the entity data so browser code can write it cheaply. Pages
// always read it back through parseTrackerFocus, which drops anything unknown.

export const TRACKER_FOCUS_COOKIE="fd-tracker-focus";
export const MAX_FOCUS=24;
