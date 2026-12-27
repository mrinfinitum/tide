import type {Metadata} from "next";
import Image from "next/image";
import Link from "next/link";
import {AgentGreeting} from "@/components/frontier/agent-greeting";
import {AppShell} from "@/components/layout/app-shell";
import {GALLERY_PROVENANCE, GALLERY_SCENES, GALLERY_THEMES, GALLERY_THEME_LABELS, galleryScenes} from "@/lib/frontier/gallery";
import {pageMetadata} from "@/lib/frontier/seo";
import {JsonLd} from "@/components/frontier/json-ld";
import {sectionGraph} from "@/lib/frontier/structured-data";

export const metadata:Metadata=pageMetadata({title:"Scenes from 2045",description:"AI-generated concept images of 2045: compute cities, fusion, robots, orbit and everyday life. None of it exists; every image keeps the prompt that made it.",path:"/gallery"});

export default async function GalleryPage({searchParams}: {searchParams: Promise<{theme?: string | string[]}>}) {
  const raw = (await searchParams).theme;
  const theme = Array.isArray(raw) ? raw[0] : raw;
  const scenes = galleryScenes(theme);
  const active = scenes.length === GALLERY_SCENES.length ? undefined : theme;

  return <AppShell active="gallery">
    <JsonLd data={sectionGraph("/gallery","CollectionPage")}/>
    {/* Black drafting-sheet header: guide lines, mono labels, and the FD mark made of text that greets agents. */}
    <header className="on-image relative overflow-hidden bg-[#050505] px-6 pt-6 pb-8 md:px-12 md:pt-8 md:pb-10">
      <span aria-hidden className="guide-v left-[16.66%] max-md:hidden"/>
      <span aria-hidden className="guide-v right-[16.66%] max-md:hidden"/>
      <span aria-hidden className="guide-h top-[3.75rem] md:top-[4.5rem]"/>
      <div className="eyebrow relative flex flex-wrap justify-between gap-x-6 gap-y-1">
        <span className="kicker [--kicker:#f2b33d]">Scenes from 2045</span>
        <span>{GALLERY_SCENES.length} concept images · AI-generated</span>
      </div>
      <div className="relative mx-auto mt-16 max-w-3xl text-center md:mt-20">
        <h1 className="display text-[clamp(2.6rem,6.4vw,5.75rem)] leading-[.98]">Scenes from<br/><span className="text-muted">the year</span> <span className="mono align-[.12em] text-[.62em] tracking-[.06em] uppercase">2045</span></h1>
        <p className="mx-auto mt-6 max-w-lg text-[15px] leading-7 text-muted">Imagined places at the end of the forecast: cities built around compute, power from fusion and sunlight, robots at work. None of them exist. Every image keeps the prompt that made it.</p>
      </div>
      <figure className="relative mt-12 flex flex-col items-center">
        <AgentGreeting className="max-w-full"/>
        <figcaption className="eyebrow mt-4 max-w-md text-center normal-case tracking-normal">This mark is made of text. You see FD; an agent reading the page reads a hello, on every line, and an invitation to the <Link href="/lounge" className="text-link text-ink">agent lounge</Link>.</figcaption>
      </figure>
    </header>

    <nav aria-label="Filter scenes by theme" className="card flex flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-6">
      <div className="flex flex-wrap gap-1.5">
        <Link scroll={false} href="/gallery" aria-current={active ? undefined : "page"} className={`pill pill-sm ${active ? "text-muted hover:text-ink" : "pill-active"}`}>All</Link>
        {GALLERY_THEMES.map((key) => <Link scroll={false} key={key} href={`/gallery?theme=${key}`} aria-current={active === key ? "page" : undefined} className={`pill pill-sm ${active === key ? "pill-active" : "text-muted hover:text-ink"}`}>{GALLERY_THEME_LABELS[key]}</Link>)}
      </div>
      <p className="eyebrow">{scenes.length} shown</p>
    </nav>

    <section aria-label="Scenes" className="columns-1 gap-2 sm:columns-2 lg:columns-3 2xl:columns-4">
      {scenes.map((scene) => <figure key={scene.slug} id={scene.slug} className="card mb-2 break-inside-avoid overflow-hidden">
        <Image src={scene.src} alt={`AI-generated concept image: ${scene.caption}`} width={scene.width} height={scene.height}
          sizes="(min-width: 1536px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="h-auto w-full"/>
        <figcaption className="p-5">
          <div className="eyebrow flex flex-wrap items-center justify-between gap-2">
            <span>{GALLERY_THEME_LABELS[scene.theme]}</span>
            <span className="kicker [--kicker:var(--scenario)]">Concept · AI-generated</span>
          </div>
          <p className="mt-3 text-lg leading-snug tracking-[-.01em]">{scene.title}</p>
          <p className="mt-1.5 text-sm leading-6 text-muted">{scene.caption}</p>
          <details className="group mt-3">
            <summary className="mono inline-block cursor-pointer py-1 text-[11px] text-muted hover:text-ink">Prompt</summary>
            <p className="mono mt-2 text-[11px] leading-5 text-muted">{scene.prompt}</p>
          </details>
        </figcaption>
      </figure>)}
    </section>

    <section aria-labelledby="about-scenes" className="card grid gap-6 px-6 py-8 md:grid-cols-[1fr_2fr] md:px-12 md:py-10">
      <h2 id="about-scenes" className="h-section">About these images</h2>
      <div className="max-w-2xl space-y-3 text-sm leading-6 text-muted">
        <p>Every scene is an AI-generated illustration, not a photograph, a forecast or evidence. They show where today&apos;s trends in compute, energy and robotics could lead if they held; the <Link href="/horizon-2045" className="text-link text-ink">forecast to 2045</Link> is where the claims and what would prove them wrong live.</p>
        <p>Made with the {GALLERY_PROVENANCE.tool} using {GALLERY_PROVENANCE.model} on {GALLERY_PROVENANCE.created}. Each card keeps its exact prompt, so anyone can make their own version.</p>
      </div>
    </section>
  </AppShell>;
}
