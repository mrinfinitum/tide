// Which AI-generated 2045 scenes each page header layers into its collage. Every scene comes from the gallery, which
// keeps its prompt, model, date and the real project it illustrates, so a header image is always traceable there.
// Pure: no network access.

import {GALLERY_SCENES, type GalleryScene} from "./gallery";

/** Scene slugs per page, the largest first. Three or four read best; the header shows at most four. */
export const HERO_COLLAGES = {
  energy: ["fusion-hall", "energy-island", "smr-plant"],
  markets: ["quantum-safe-payments", "desert-compute", "digital-euro", "compute-hall"],
} as const satisfies Record<string, readonly string[]>;

export type HeroCollageKey = keyof typeof HERO_COLLAGES;

/** The scenes for a page's header, in order. Throws on a slug the gallery does not hold, so a typo fails the build. */
export function collageScenes(key: HeroCollageKey): GalleryScene[] {
  return HERO_COLLAGES[key].slice(0, 4).map((slug) => {
    const scene = GALLERY_SCENES.find((item) => item.slug === slug);
    if (!scene) throw new Error(`Header collage "${key}": no gallery scene "${slug}"`);
    return scene;
  });
}
