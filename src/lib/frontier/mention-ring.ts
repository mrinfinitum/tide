// Geometry for the tracker's segmented share-of-mentions ring. Pure and deterministic, so the drawing always
// matches the counts: each group gets a run of segments in proportion to its mentions (largest remainder).

import {sectorPath} from "@/lib/threat/meter";

export interface RingShare<K extends string> { key: K; total: number }
export interface RingSegment<K extends string> { index: number; key: K; path: string }

/** Splits `count` segments across the groups in proportion to their totals. Order follows the input. */
export function allocateSegments<K extends string>(shares: readonly RingShare<K>[], count: number): K[] {
  const sum = shares.reduce((total, share) => total + Math.max(0, share.total), 0);
  if (sum <= 0 || count <= 0) return [];
  const exact = shares.map((share) => (Math.max(0, share.total) / sum) * count);
  const whole = exact.map(Math.floor);
  let left = count - whole.reduce((a, b) => a + b, 0);
  // Hand the remaining segments to the largest fractional parts; ties go to the earlier group.
  const byRemainder = exact.map((value, index) => ({index, rest: value - whole[index]})).sort((a, b) => b.rest - a.rest || a.index - b.index);
  for (const {index} of byRemainder) { if (left <= 0) break; whole[index] += 1; left -= 1; }
  return shares.flatMap((share, index) => Array.from({length: whole[index]}, () => share.key));
}

/** A full ring of segments starting at 12 o'clock, clockwise, coloured by the group each segment belongs to. */
export function buildMentionRing<K extends string>(shares: readonly RingShare<K>[], options: {segments?: number; size?: number; thickness?: number; gap?: number} = {}): RingSegment<K>[] {
  const count = options.segments ?? 48, size = options.size ?? 320, thickness = options.thickness ?? 34, gap = options.gap ?? 2.2;
  const cx = size / 2, cy = size / 2, outer = size / 2 - 2, inner = outer - thickness, step = 360 / count;
  return allocateSegments(shares, count).map((key, index) => ({
    index, key,
    path: sectorPath(cx, cy, inner, outer, -90 + index * step + gap / 2, -90 + (index + 1) * step - gap / 2),
  }));
}
