import Image from "next/image";
import Link from "next/link";
import {collageScenes, type HeroCollageKey} from "@/lib/frontier/hero-collage";

/** Where each scene sits in the collage, largest first: an arch, a circle, a tilted card and a pill. Percentages of
 *  the frame, so the same arrangement scales from a phone to the header's right column. */
const SHAPES = [
  {frame: "left-[22%] top-0 h-[86%] w-[50%] rounded-t-full rounded-b-[22px] z-0", sizes: "(min-width: 1024px) 280px, 50vw", mark: "left-[47%] top-[2%]"},
  {frame: "bottom-0 left-0 aspect-square w-[40%] rounded-full outline outline-1 outline-offset-[6px] outline-white/25 z-10", sizes: "(min-width: 1024px) 220px, 40vw", mark: "left-[1%] bottom-[41%]"},
  {frame: "right-0 top-[8%] aspect-[4/5] w-[32%] rotate-[4deg] rounded-[18px] z-10", sizes: "(min-width: 1024px) 180px, 32vw", mark: "right-[1%] top-[1%]"},
  {frame: "bottom-[3%] right-[4%] aspect-[2/1] w-[34%] rounded-full z-20", sizes: "(min-width: 1024px) 190px, 34vw", mark: "right-[39%] bottom-[1%]"},
] as const;

const STRIP = [
  "h-[5.5rem] w-[4.25rem] rounded-t-full rounded-b-[12px]",
  "size-[4.5rem] rounded-full outline outline-1 outline-offset-[4px] outline-white/25 -ml-3 mt-4",
  "h-[3.25rem] w-[6.5rem] rounded-full -ml-3 mt-1",
] as const;

/** The small form, for a header whose right side already holds a chart: three cut-outs in a row under the text, with
 *  the same AI-generated label and gallery links. */
export function HeroCollageStrip({page}: {page: HeroCollageKey}) {
  const scenes = collageScenes(page).slice(0, 3);
  return <figure className="mt-8 flex max-w-xl flex-wrap items-center gap-x-6 gap-y-4 border-t border-white/10 pt-6">
    <div className="flex shrink-0 items-start">
      {scenes.map((scene, index) => <div key={scene.slug} className={`relative overflow-hidden bg-white/5 shadow-[0_12px_30px_-12px_rgba(0,0,0,.8)] ${STRIP[index]}`} style={{zIndex: 3 - index}}>
        <Image src={scene.src} alt="" fill sizes="120px" className="object-cover saturate-[.85]"/>
        <span aria-hidden className="absolute inset-0 bg-[var(--glow-a)] opacity-25 mix-blend-color"/>
      </div>)}
    </div>
    <figcaption className="min-w-[12rem] flex-1 text-[12px] leading-5 text-inverse-muted">
      Concept images of 2045, AI-generated: {scenes.map((scene, index) => <span key={scene.slug}>{index > 0 && " · "}<Link href={`/gallery#${scene.slug}`} className="underline decoration-white/25 underline-offset-2 hover:text-white">{scene.title.toLowerCase()}</Link></span>)}. Prompts, models and the real projects are in the 2045 gallery.
    </figcaption>
  </figure>;
}

/**
 * The header's picture: AI-generated 2045 scenes from the gallery, cut into shapes and layered, tinted toward the
 * page's color. The caption says they are AI-generated and links each one to its gallery entry, which keeps the
 * prompt, the model and the real project it illustrates. Decorative to screen readers apart from that caption.
 */
export function HeroCollage({page}: {page: HeroCollageKey}) {
  const scenes = collageScenes(page);
  return <figure className="min-w-0">
    <div className="relative mx-auto aspect-[6/5] w-full max-w-[34rem] lg:mr-0">
      {/* A halftone field and an orbit drawn behind and through the cut-outs. */}
      <div aria-hidden className="collage-halftone absolute -left-[4%] top-[18%] h-[60%] w-[60%]"/>
      <svg aria-hidden viewBox="0 0 600 500" className="pointer-events-none absolute inset-0 z-30 h-full w-full overflow-visible">
        <ellipse cx="300" cy="260" rx="292" ry="118" transform="rotate(-14 300 260)" fill="none" stroke="rgba(255,255,255,.22)" strokeWidth="1" strokeDasharray="2 6"/>
        <circle cx="34" cy="314" r="3.5" fill="var(--glow-a)"/>
        <circle cx="566" cy="196" r="3.5" fill="rgba(255,255,255,.8)"/>
        <path d="M548 452h28M562 438v28" stroke="rgba(255,255,255,.35)" strokeWidth="1"/>
      </svg>
      {scenes.map((scene, index) => {
        const shape = SHAPES[index];
        return <div key={scene.slug} className={`absolute overflow-hidden bg-white/5 shadow-[0_24px_60px_-20px_rgba(0,0,0,.8)] ${shape.frame}`}>
          <Image src={scene.src} alt="" fill sizes={shape.sizes} className="object-cover saturate-[.85]" priority={index === 0}/>
          <span aria-hidden className="absolute inset-0 bg-[var(--glow-a)] opacity-25 mix-blend-color"/>
          <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/35 to-transparent"/>
        </div>;
      })}
      {scenes.map((scene, index) => <span key={scene.slug} aria-hidden className={`mono absolute z-40 text-[10px] tracking-[.08em] text-white/70 ${SHAPES[index].mark}`}>{String(index + 1).padStart(2, "0")}</span>)}
    </div>
    <figcaption className="mx-auto mt-5 max-w-[34rem] text-[12px] leading-5 text-inverse-muted lg:mr-0">
      Concept images of 2045, AI-generated: {scenes.map((scene, index) => <span key={scene.slug}>{index > 0 && " · "}<span className="mono text-white/60">{String(index + 1).padStart(2, "0")}</span> <Link href={`/gallery#${scene.slug}`} className="underline decoration-white/25 underline-offset-2 hover:text-white">{scene.title.toLowerCase()}</Link></span>)}. Each opens in the 2045 gallery with its prompt, model and the real project behind it.
    </figcaption>
  </figure>;
}
