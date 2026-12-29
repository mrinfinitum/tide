import type {Metadata} from "next";
import Image from "next/image";
import Link from "next/link";
import {AgentGreeting} from "@/components/frontier/agent-greeting";
import {AppShell} from "@/components/layout/app-shell";
import {GALLERY_CONCEPTS, GALLERY_RETIRED_ON, GALLERY_SCENES, GALLERY_THEMES, GALLERY_THEME_LABELS, PROJECT_STATUS_LABELS, formatSourceDate, galleryMakers, galleryScenes, retiredScenes, sceneForecasts} from "@/lib/frontier/gallery";
import {pageMetadata} from "@/lib/frontier/seo";
import {JsonLd} from "@/components/frontier/json-ld";
import {sectionGraph} from "@/lib/frontier/structured-data";
import {CardMotion,SHUFFLE} from "@/components/ui/card-shuffle";

export const metadata:Metadata=pageMetadata({title:"Scenes from 2045",description:"AI-generated illustrations of real projects imagined in 2045: data center campuses, fusion plants, humanoid robot lines, energy islands and more. Each names the real project, its status and a source; every image keeps the prompt that made it.",path:"/gallery"});

export default async function GalleryPage({searchParams}: {searchParams: Promise<{theme?: string | string[]}>}) {
  const raw = (await searchParams).theme;
  const theme = Array.isArray(raw) ? raw[0] : raw;
  const scenes = galleryScenes(theme);
  const active = scenes.length === GALLERY_SCENES.length ? undefined : theme;
  const retired = retiredScenes(active);

  return <AppShell active="gallery">
    <JsonLd data={sectionGraph("/gallery","CollectionPage")}/>
    {/* Black drafting-sheet header: guide lines, mono labels, and the FD mark made of text that greets agents. */}
    <header className="on-image relative overflow-hidden bg-[#050505] px-6 pt-6 pb-8 md:px-12 md:pt-8 md:pb-10">
      <span aria-hidden className="guide-v left-[16.66%] max-md:hidden"/>
      <span aria-hidden className="guide-v right-[16.66%] max-md:hidden"/>
      <span aria-hidden className="guide-h top-[3.75rem] md:top-[4.5rem]"/>
      <div className="eyebrow relative flex flex-wrap justify-between gap-x-6 gap-y-1">
        <span className="kicker [--kicker:#f2b33d]">Scenes from 2045</span>
        <span>{GALLERY_SCENES.length} illustrations of real projects · AI-generated</span>
      </div>
      <div className="relative mx-auto mt-16 max-w-3xl text-center md:mt-20">
        <h1 className="display text-[clamp(2.6rem,6.4vw,5.75rem)] leading-[.98]">Scenes from<br/><span className="text-muted">the year</span> <span className="mono align-[.12em] text-[.62em] tracking-[.06em] uppercase">2045</span></h1>
        <p className="mx-auto mt-6 max-w-lg text-[15px] leading-7 text-muted">Every scene starts from a project that exists today as a build, a plan or a published concept, imagined as it might look in 2045. The pictures are AI-generated illustrations, not photographs of the real thing. Each card names the project, says how far along it is and links to the source.</p>
      </div>
      <figure className="relative mt-12 flex flex-col items-center">
        <AgentGreeting className="max-w-full"/>
        <figcaption className="eyebrow mt-4 max-w-md text-center normal-case tracking-normal">This mark is made of text. You see FD; an agent reading the page reads a hello, on every line, and an invitation to the <Link href="/lounge" className="text-link text-ink">agent lounge</Link>.</figcaption>
      </figure>
    </header>

    <nav aria-label="Filter scenes by theme" className="card flex flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-6">
      <div className="flex flex-wrap gap-1.5">
        <Link scroll={false} transitionTypes={[SHUFFLE]} href="/gallery" aria-current={active ? undefined : "page"} className={`pill pill-sm ${active ? "text-muted hover:text-ink" : "pill-active"}`}>All</Link>
        {GALLERY_THEMES.map((key) => <Link scroll={false} transitionTypes={[SHUFFLE]} key={key} href={`/gallery?theme=${key}`} aria-current={active === key ? "page" : undefined} className={`pill pill-sm ${active === key ? "pill-active" : "text-muted hover:text-ink"}`}>{GALLERY_THEME_LABELS[key]}</Link>)}
      </div>
      <p className="eyebrow">{scenes.length} shown</p>
    </nav>

    <section aria-label="Scenes" className="columns-1 gap-2 sm:columns-2 lg:columns-3 2xl:columns-4">
      {scenes.map((scene) => <CardMotion key={scene.slug} id={`scene-${scene.slug}`}><figure id={scene.slug} className="card mb-2 break-inside-avoid overflow-hidden">
        <Image src={scene.src} alt={`AI-generated illustration, not a photograph: ${scene.caption}`} width={scene.width} height={scene.height}
          sizes="(min-width: 1536px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="h-auto w-full"/>
        <figcaption className="p-5">
          <div className="eyebrow flex flex-wrap items-center justify-between gap-2">
            <span>{GALLERY_THEME_LABELS[scene.theme]}</span>
            <span className="kicker [--kicker:var(--scenario)]">Illustration · AI-generated</span>
          </div>
          <p className="mt-3 text-lg leading-snug tracking-[-.01em]">{scene.title}</p>
          <p className="mt-1.5 text-sm leading-6 text-muted">{scene.caption}</p>
          <div className="mt-4 border-t border-line pt-4">
            <p className="eyebrow">Real project</p>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm leading-6"><span className="font-medium">{scene.project.name}</span><span className="tag">{PROJECT_STATUS_LABELS[scene.project.status]}</span></p>
            <p className="mt-1 text-sm leading-6 text-muted">{scene.project.note}</p>
            <ul className="mt-2 space-y-1 text-xs leading-5 text-muted">{scene.project.sources.map((source) => <li key={source.uri}>
              Source: <a href={source.uri} className="text-link text-ink" target="_blank" rel="noopener noreferrer">{source.title}<span className="sr-only"> (opens in a new tab)</span></a>, {source.publisher}, {formatSourceDate(source.published)}. Retrieved {formatSourceDate(source.retrieved_at.slice(0, 10))}.
            </li>)}</ul>
            {sceneForecasts(scene).length > 0 && <p className="mt-2 text-xs leading-5 text-muted">Bears on the forecast {sceneForecasts(scene).map((forecast, index) => <span key={forecast.id}>{index > 0 ? " and " : ""}<Link href={`/horizon-2045#${forecast.id}`} className="text-link text-ink">{forecast.claim}</Link> ({forecast.horizon})</span>)}.</p>}
          </div>
          <details className="group mt-3">
            <summary className="mono inline-block cursor-pointer py-1 text-[11px] text-muted hover:text-ink">Prompt · {scene.made.model} · {formatSourceDate(scene.created)}</summary>
            <p className="mt-2 text-xs leading-5 text-muted">Made with {scene.made.tool} using {scene.made.model}{scene.edits ? `; ${scene.edits}` : ""}.</p>
            <p className="mono mt-2 text-[11px] leading-5 text-muted">{scene.prompt}</p>
          </details>
        </figcaption>
      </figure></CardMotion>)}
    </section>

    {!active && <section aria-labelledby="forecast-concepts" className="card px-6 py-8 md:px-12 md:py-10">
      <p className="eyebrow">Concepts · not real projects</p>
      <h2 id="forecast-concepts" className="h-section mt-3">Forecast concepts</h2>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">The wall above shows real projects. These picture parts of the <Link href="/horizon-2045" className="text-link text-ink">forecast to 2045</Link> that no single project stands for: early sightings, arguments on the radar, the year slider and other people&apos;s forecasts. They are AI-generated concepts, not real projects and not photographs, and each links to the part of the forecast it pictures.</p>
      <div className="mt-6 grid items-start gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {GALLERY_CONCEPTS.map((scene) => <figure key={scene.slug} id={scene.slug} className="overflow-hidden rounded-[14px] border border-line">
          <Image src={scene.src} alt={`AI-generated concept image, not a photograph and not a real project: ${scene.caption}`} width={scene.width} height={scene.height}
            sizes="(min-width: 1024px) 22vw, (min-width: 640px) 45vw, 90vw" className="aspect-[4/3] w-full object-cover"/>
          <figcaption className="p-4">
            <p className="eyebrow">AI-generated concept · Not a real project · Not a photograph</p>
            <p className="mt-2 leading-snug">{scene.title}</p>
            <p className="mt-1 text-sm leading-6 text-muted">{scene.caption}</p>
            <p className="mt-2 text-xs leading-5 text-muted">Pictures <Link href={`/horizon-2045#${scene.pictures.anchor}`} className="text-link text-ink">{scene.pictures.label}</Link> on the forecast page.</p>
            <details className="mt-2">
              <summary className="mono inline-block cursor-pointer py-1 text-[11px] text-muted hover:text-ink">Prompt · {scene.made.model} · {formatSourceDate(scene.created)}</summary>
              <p className="mt-2 text-xs leading-5 text-muted">Made with {scene.made.tool} using {scene.made.model}.</p>
              <p className="mono mt-2 text-[11px] leading-5 text-muted">{scene.prompt}</p>
            </details>
          </figcaption>
        </figure>)}
      </div>
    </section>}

    {retired.length > 0 && <section aria-labelledby="retired-scenes" className="card px-6 py-8 md:px-12 md:py-10">
      <p className="eyebrow">Off the wall since {formatSourceDate(GALLERY_RETIRED_ON)}</p>
      <h2 id="retired-scenes" className="h-section mt-3">Retired scenes</h2>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">The first version of this page also showed these. They show no real project, so they are no longer part of the wall, but they were published here and shared elsewhere, so each stays with its prompt. They are AI-generated, not photographs, and not based on any real project.</p>
      <div className="mt-6 grid items-start gap-2 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {retired.map((scene) => <figure key={scene.slug} id={scene.slug} className="overflow-hidden rounded-[14px] border border-line">
          <Image src={scene.src} alt={`AI-generated image, not a photograph and not a real project: ${scene.caption}`} width={scene.width} height={scene.height}
            sizes="(min-width: 1536px) 20vw, (min-width: 1024px) 28vw, (min-width: 640px) 45vw, 90vw" className="aspect-[4/3] w-full object-cover"/>
          <figcaption className="p-4">
            <p className="eyebrow">AI-generated · Not a real project · Not a photograph</p>
            <p className="mt-2 leading-snug">{scene.title}</p>
            <p className="mt-1 text-sm leading-6 text-muted">{scene.caption}</p>
            <details className="mt-2">
              <summary className="mono inline-block cursor-pointer py-1 text-[11px] text-muted hover:text-ink">Prompt · {scene.made.model} · {formatSourceDate(scene.created)}</summary>
              <p className="mt-2 text-xs leading-5 text-muted">Made with {scene.made.tool} using {scene.made.model}.</p>
              <p className="mono mt-2 text-[11px] leading-5 text-muted">{scene.prompt}</p>
            </details>
          </figcaption>
        </figure>)}
      </div>
    </section>}

    <section aria-labelledby="about-scenes" className="card grid gap-6 px-6 py-8 md:grid-cols-[1fr_2fr] md:px-12 md:py-10">
      <h2 id="about-scenes" className="h-section">About these images</h2>
      <div className="max-w-2xl space-y-3 text-sm leading-6 text-muted">
        <p>Every scene is an AI-generated illustration, not a photograph, a forecast or evidence. Each one starts from a real project and imagines how it might look in 2045 if it is built and keeps growing. The real project may be smaller, look different, run late or never be finished; the source on each card says what has actually been announced. The forecast concepts and retired scenes below the wall show no real project, and every one of their cards says so.</p>
        <p>Status means what the source said when we retrieved it: <strong className="font-medium text-ink">{PROJECT_STATUS_LABELS["in-the-works"]}</strong> is under construction or operating and expanding, <strong className="font-medium text-ink">{PROJECT_STATUS_LABELS.planned}</strong> is announced or scheduled but not yet built, and <strong className="font-medium text-ink">{PROJECT_STATUS_LABELS.concept}</strong> is a published design with no construction. The <Link href="/horizon-2045" className="text-link text-ink">forecast to 2045</Link> is where the claims and what would prove them wrong live.</p>
        <p>Made with {galleryMakers().map((maker) => `${maker.tool} using ${maker.model}`).join("; ")}. Each card keeps its tool, model, exact prompt and the date it was made, so anyone can make their own version. Frontier Drift has no tie to any of the projects shown.</p>
      </div>
    </section>
  </AppShell>;
}
