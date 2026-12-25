// The site's identity hues, in fixed order. Each index maps to a CSS class hue-1 … hue-5 defined in
// globals.css (see "Palette" there). Identity hues tell groups apart; they never carry meaning, so the
// group's name is always shown beside its colour.
export const IDENTITY_HUES = ["blue", "orange", "violet", "green", "magenta"] as const;

/** The hue class for the nth group (0-based). Past five, hues repeat, so callers keep lists to five. */
export function hueClass(index: number): "hue-1" | "hue-2" | "hue-3" | "hue-4" | "hue-5" {
  const n = ((index % IDENTITY_HUES.length) + IDENTITY_HUES.length) % IDENTITY_HUES.length;
  return `hue-${n + 1}` as "hue-1" | "hue-2" | "hue-3" | "hue-4" | "hue-5";
}
