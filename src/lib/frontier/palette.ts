// The site's identity hues, in fixed order. Each index maps to a CSS class hue-1 … hue-6 defined in
// globals.css (see "Palette" there). Identity hues tell groups apart; they never carry meaning, so the
// group's name is always shown beside its colour.
export const IDENTITY_HUES = ["blue", "orange", "violet", "green", "magenta", "amber"] as const;
export type HueClass = "hue-1" | "hue-2" | "hue-3" | "hue-4" | "hue-5" | "hue-6";

/** The hue class for the nth group (0-based). Past six, hues repeat, so callers keep lists to six. Amber (hue-6) was
 *  added for the Tracker's Energy group (27 Dec 2026), validated with the dataviz checks against the other five in both themes. */
export function hueClass(index: number): HueClass {
  const n = ((index % IDENTITY_HUES.length) + IDENTITY_HUES.length) % IDENTITY_HUES.length;
  return `hue-${n + 1}` as HueClass;
}
