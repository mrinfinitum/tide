import {describe, expect, it} from "vitest";
import {HERO_COLLAGES, collageScenes, type HeroCollageKey} from "./hero-collage";

describe("header collages", () => {
  it("draws every image from a gallery scene, which records how it was made", () => {
    for (const key of Object.keys(HERO_COLLAGES) as HeroCollageKey[]) {
      const scenes = collageScenes(key);
      expect(scenes.length, key).toBeGreaterThanOrEqual(2);
      expect(scenes.length, key).toBeLessThanOrEqual(4);
      for (const scene of scenes) {
        expect(scene.src, scene.slug).toMatch(/^\/images\//);
        expect(scene.made.model.length, scene.slug).toBeGreaterThan(3);
        expect(scene.prompt.length, scene.slug).toBeGreaterThan(80);
      }
    }
  });
  it("never repeats a scene across headers, so neighbouring pages look different", () => {
    const all = Object.values(HERO_COLLAGES).flat();
    expect(new Set(all).size).toBe(all.length);
  });
  it("uses each scene once per header", () => {
    for (const slugs of Object.values(HERO_COLLAGES)) expect(new Set(slugs).size).toBe(slugs.length);
  });
});
