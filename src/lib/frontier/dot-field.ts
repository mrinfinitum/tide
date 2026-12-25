// Geometry for the home page's animated dot terrain: a grid of dots on a ground plane seen in
// perspective, rolling toward the viewer as slow swells. Pure functions, so the drawing component only
// paints what these return. Decoration only: no data is encoded in it.

export const DOT_FIELD = {
  gap: 15, // pixels between dots along the bottom row
  depth: 3.4, // farthest row depth, as a multiple of the nearest
  amplitude: 0.16, // swell height, as a fraction of the camera height
  speed: 0.05, // forward drift, in camera heights per second
  levels: 8, // opacity steps, so dots can be painted in a few batched paths
} as const;

export type Dot = {x: number; y: number; r: number; level: number};

// Swell height at a world position (in camera heights) and time, normalised to 0..1.
export function swell(wx: number, wz: number, t: number): number {
  const h =
    0.5 * Math.sin(2.6 * wx + 1.9 * wz - 0.55 * t) +
    0.3 * Math.sin(4.9 * wx - 3.4 * wz + 0.4 * t + 1.3) +
    0.2 * Math.sin(1.1 * wx + 5.6 * wz + 0.22 * t + 2.1);
  return (h + 1) / 2;
}

// Every visible dot for a canvas of width × height (CSS pixels) at time t (seconds). The camera sits one
// unit above the plane; the nearest row lands on the bottom edge and farther rows rise toward the top,
// drawing closer together and dimmer. `level` runs from 1 (faint) to DOT_FIELD.levels (brightest).
export function dotField(width: number, height: number, t: number): Dot[] {
  if (width <= 0 || height <= 0) return [];
  const {gap, depth, amplitude, speed, levels} = DOT_FIELD;
  const focal = height; // nearest row (z = 1) projects to y = height
  const spacing = gap / focal;
  const scroll = (t * speed) % spacing;
  const cx = width / 2;
  const dots: Dot[] = [];
  for (let row = Math.ceil((depth - 1) / spacing); row >= -1; row--) {
    const wz = 1 + row * spacing;
    const z = wz - scroll;
    if (z < 0.96) continue;
    const far = (z - 1) / (depth - 1); // 0 nearest, 1 farthest
    const fade = Math.max(0, 1 - far) ** 1.25;
    if (fade <= 0) continue;
    const halfSpan = ((width / 2 + gap) * z) / focal;
    for (let i = Math.ceil(-halfSpan / spacing); i * spacing <= halfSpan; i++) {
      const wx = i * spacing;
      const h = swell(wx, wz, t);
      const y = ((1 - h * amplitude) * focal) / z;
      if (y > height + 3) continue;
      const strength = fade * (0.16 + 0.84 * h * h);
      const level = Math.round(strength * levels);
      if (level < 1) continue;
      dots.push({x: cx + (wx * focal) / z, y, r: Math.min(2.2, Math.max(0.55, (0.7 + 1.1 * h) / z)), level});
    }
  }
  return dots;
}
