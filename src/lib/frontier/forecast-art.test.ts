import {existsSync, readdirSync} from "node:fs";
import path from "node:path";
import sharp from "sharp";
import {describe, expect, it} from "vitest";
import {FORECASTS} from "./forecasts";
import {FORECAST_ART, FORECAST_ART_STYLE} from "./forecast-art";

describe("forecast illustrations", () => {
  it("has exactly one entry per forecast, with alt text and a prompt in the shared style", () => {
    expect(FORECAST_ART.map((entry) => entry.id).toSorted()).toEqual(FORECASTS.map((forecast) => forecast.id).toSorted());
    for (const entry of FORECAST_ART) {
      expect(entry.alt.length, entry.id).toBeGreaterThan(10);
      expect(entry.prompt.endsWith(`${FORECAST_ART_STYLE}.`), entry.id).toBe(true);
    }
  });

  it("points every made image at its file, with the recorded size", async () => {
    for (const {id, image} of FORECAST_ART) {
      if (!image) continue;
      expect(image.src).toBe(`/images/forecasts/${id}.webp`);
      const file = path.join(process.cwd(), "public", image.src);
      expect(existsSync(file), image.src).toBe(true);
      const meta = await sharp(file).metadata();
      expect([meta.width, meta.height], id).toEqual([image.width, image.height]);
      expect(image.created).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("serves no forecast image that no entry uses", () => {
    const dir = path.join(process.cwd(), "public/images/forecasts");
    const used = new Set(FORECAST_ART.flatMap((entry) => entry.image ? [entry.image.src] : []));
    const files = existsSync(dir) ? readdirSync(dir).map((file) => `/images/forecasts/${file}`) : [];
    expect(files.filter((file) => !used.has(file))).toEqual([]);
  });
});
