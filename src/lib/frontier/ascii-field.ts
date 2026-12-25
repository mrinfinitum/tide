// A moving field of ASCII characters for the FD mark. Each cell's character comes from a density ramp,
// driven by smooth value noise that drifts over time: dense characters inside the mark, sparse ones
// outside, where the greeting's own letters show through faintly. Pure and deterministic for a given t.

export const ASCII_RAMP = " .:-=+*#%@";

export type AsciiCell = {ch: string; alpha: number; mark: boolean};

function hash(x: number, y: number): number {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

const smooth = (t: number) => t * t * (3 - 2 * t);

/** Value noise in [0, 1], continuous in x and y. */
export function valueNoise(x: number, y: number): number {
  const x0 = Math.floor(x), y0 = Math.floor(y);
  const fx = smooth(x - x0), fy = smooth(y - y0);
  const top = hash(x0, y0) + (hash(x0 + 1, y0) - hash(x0, y0)) * fx;
  const bottom = hash(x0, y0 + 1) + (hash(x0 + 1, y0 + 1) - hash(x0, y0 + 1)) * fx;
  return top + (bottom - top) * fy;
}

const rampChar = (v: number, from: number, to: number) => ASCII_RAMP[Math.round(from + Math.min(1, Math.max(0, v)) * (to - from))];

/**
 * One frame. `mask` marks the cells of the FD shape; `text` holds the greeting characters at each cell.
 * `t` is time in seconds.
 */
export function asciiFrame(mask: readonly (readonly boolean[])[], text: readonly string[], t: number): AsciiCell[][] {
  return mask.map((row, r) => row.map((inMark, c) => {
    if (inMark) {
      // A slow diagonal swell plus fine noise, so the mark breathes without ever losing its shape.
      const swell = 0.5 + 0.5 * Math.sin(c * 0.16 - r * 0.32 + t * 1.6);
      const grain = valueNoise(c * 0.35 + t * 0.9, r * 0.6 - t * 0.5);
      const v = 0.35 * swell + 0.65 * grain;
      return {ch: rampChar(v, 6, 9), alpha: 0.72 + 0.28 * v, mark: true};
    }
    const n = valueNoise(c * 0.07 - t * 0.22, r * 0.2 + t * 0.12) * 0.75 + valueNoise(c * 0.21 + t * 0.4, r * 0.45) * 0.25;
    const v = Math.max(0, n - 0.56) * 2.6;
    if (v < 0.16) return {ch: text[r]?.[c] ?? " ", alpha: 0.11, mark: false};
    return {ch: rampChar(v, 1, 4), alpha: 0.12 + 0.28 * v, mark: false};
  }));
}
