import {existsSync, readFileSync, readdirSync} from "node:fs";
import path from "node:path";
import sharp from "sharp";
import {describe, expect, it} from "vitest";
import {FORECASTS} from "./forecasts";
import {GALLERY_CONCEPTS, GALLERY_SCENES, GALLERY_THEMES, PROJECT_STATUSES, RETIRED_SCENES, formatSourceDate, galleryScenes, retiredScenes, sceneForecasts} from "./gallery";

const ALL_SCENES = [...GALLERY_SCENES, ...GALLERY_CONCEPTS, ...RETIRED_SCENES];

describe("2045 gallery", () => {
  it("has unique slugs and a prompt, title and caption for every scene, retired ones included", () => {
    expect(new Set(ALL_SCENES.map((scene) => scene.slug)).size).toBe(ALL_SCENES.length);
    for (const scene of ALL_SCENES) {
      expect(scene.prompt.length).toBeGreaterThan(80);
      expect(scene.title).not.toBe("");
      expect(scene.caption).not.toBe("");
    }
  });

  it("points every scene at an image file whose size matches the recorded dimensions", async () => {
    for (const scene of ALL_SCENES) {
      const file = path.join(process.cwd(), "public", scene.src);
      expect(existsSync(file), scene.src).toBe(true);
      const meta = await sharp(file).metadata();
      expect([meta.width, meta.height], scene.slug).toEqual([scene.width, scene.height]);
    }
  });

  it("ties every scene to a real project with a status and a sourced, timestamped citation", () => {
    for (const scene of GALLERY_SCENES) {
      const {project} = scene;
      expect(project.name.length, scene.slug).toBeGreaterThan(2);
      expect(PROJECT_STATUSES, scene.slug).toContain(project.status);
      expect(project.note.length, scene.slug).toBeGreaterThan(40);
      expect(project.sources.length, scene.slug).toBeGreaterThan(0);
      for (const source of project.sources) {
        expect(source.uri, scene.slug).toMatch(/^https:\/\/[^\s]+$/);
        expect(source.title.length, scene.slug).toBeGreaterThan(2);
        expect(source.publisher.length, scene.slug).toBeGreaterThan(1);
        if (source.published !== null) expect(source.published, scene.slug).toMatch(/^\d{4}(-\d{2}(-\d{2})?)?$/);
        expect(Number.isNaN(Date.parse(source.retrieved_at)), scene.slug).toBe(false);
        expect(source.retrieved_at, scene.slug).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
        if (source.content_hash !== null) expect(source.content_hash, scene.slug).toMatch(/^[0-9a-f]{64}$/);
        // A source cannot be published after we retrieved it.
        if (source.published !== null) expect(source.published <= source.retrieved_at.slice(0, 10), scene.slug).toBe(true);
      }
      expect(scene.created, scene.slug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(scene.made.tool.length, scene.slug).toBeGreaterThan(3);
      expect(scene.made.model.length, scene.slug).toBeGreaterThan(3);
      expect(scene.prompt.length, scene.slug).toBeGreaterThan(80);
    }
  });

  it("links only to forecasts that exist", () => {
    const ids = new Set(FORECASTS.map((forecast) => forecast.id));
    for (const scene of GALLERY_SCENES) {
      for (const id of scene.forecasts ?? []) expect(ids.has(id), `${scene.slug} → ${id}`).toBe(true);
      expect(sceneForecasts(scene)).toHaveLength(scene.forecasts?.length ?? 0);
    }
  });

  it("links every forecast concept to a section that exists on the forecast page", () => {
    const page = readFileSync(path.join(process.cwd(), "src/app/horizon-2045/page.tsx"), "utf8");
    for (const concept of GALLERY_CONCEPTS) {
      expect(page.includes(`id="${concept.pictures.anchor}"`), `${concept.slug} → #${concept.pictures.anchor}`).toBe(true);
      expect(concept.pictures.label.length, concept.slug).toBeGreaterThan(3);
    }
  });

  it("serves no gallery image that no scene uses", () => {
    const used = new Set(ALL_SCENES.map((scene) => scene.src));
    const files = readdirSync(path.join(process.cwd(), "public/images/2045")).map((file) => `/images/2045/${file}`);
    expect(files.filter((file) => !used.has(file))).toEqual([]);
  });

  it("formats source dates for display", () => {
    expect(formatSourceDate("2025-03-18")).toBe("18 Mar 2025");
    expect(formatSourceDate("2025-03")).toBe("Mar 2025");
    expect(formatSourceDate("2025")).toBe("2025");
    expect(formatSourceDate(null)).toBe("undated");
  });

  it("filters by a known theme and ignores unknown ones", () => {
    for (const theme of GALLERY_THEMES) {
      const scenes = galleryScenes(theme);
      expect(scenes.length).toBeGreaterThan(0);
      expect(scenes.every((scene) => scene.theme === theme)).toBe(true);
    }
    expect(galleryScenes("nonsense")).toHaveLength(GALLERY_SCENES.length);
    expect(galleryScenes(undefined)).toHaveLength(GALLERY_SCENES.length);
    expect(retiredScenes("space").every((scene) => scene.theme === "space")).toBe(true);
    expect(retiredScenes(undefined)).toHaveLength(RETIRED_SCENES.length);
  });
});
