import {existsSync} from "node:fs";
import path from "node:path";
import sharp from "sharp";
import {describe, expect, it} from "vitest";
import {GALLERY_SCENES, GALLERY_THEMES, galleryScenes} from "./gallery";

describe("2045 gallery", () => {
  it("has unique slugs and a prompt, title and caption for every scene", () => {
    expect(new Set(GALLERY_SCENES.map((scene) => scene.slug)).size).toBe(GALLERY_SCENES.length);
    for (const scene of GALLERY_SCENES) {
      expect(scene.prompt.length).toBeGreaterThan(80);
      expect(scene.title).not.toBe("");
      expect(scene.caption).not.toBe("");
    }
  });

  it("points every scene at an image file whose size matches the recorded dimensions", async () => {
    for (const scene of GALLERY_SCENES) {
      const file = path.join(process.cwd(), "public", scene.src);
      expect(existsSync(file), scene.src).toBe(true);
      const meta = await sharp(file).metadata();
      expect([meta.width, meta.height], scene.slug).toEqual([scene.width, scene.height]);
    }
  });

  it("filters by a known theme and ignores unknown ones", () => {
    for (const theme of GALLERY_THEMES) {
      const scenes = galleryScenes(theme);
      expect(scenes.length).toBeGreaterThan(0);
      expect(scenes.every((scene) => scene.theme === theme)).toBe(true);
    }
    expect(galleryScenes("nonsense")).toHaveLength(GALLERY_SCENES.length);
    expect(galleryScenes(undefined)).toHaveLength(GALLERY_SCENES.length);
  });
});
