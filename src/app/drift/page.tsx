import type {CSSProperties} from "react";
import type {Metadata} from "next";
import Image from "next/image";
import Link from "next/link";
import {AppShell} from "@/components/layout/app-shell";
import {PageHero} from "@/components/layout/page-hero";
import {JsonLd} from "@/components/frontier/json-ld";
import {AskDrift} from "@/components/drift/ask-drift";
import {DeskClock} from "@/components/drift/desk-clock";
import {pageMetadata} from "@/lib/frontier/seo";
import {SOCIAL_PROFILES} from "@/lib/frontier/social";
import {sectionGraph} from "@/lib/frontier/structured-data";

export const metadata:Metadata=pageMetadata({title:"Meet Drift",description:"Drift was sent back from 2045 to help you through the AI years. Every time he packs to go home, real AI news keeps him here. Meet the puppet host of Still Not Home.",path:"/drift"});

// The NOW face of the desk clock shows the real year, so the page is rendered per request.
export const dynamic="force-dynamic";

// The show in three beats, a few words each; the stamps are the third beat's picture.
const SHOW=[
  {kicker:"The week in AI",tone:"var(--sea)",line:"Real stories, dated and sourced on screen."},
  {kicker:"Not allowed to say",tone:"var(--amber)",line:"He's from 2045. He can't tell you about it."},
  {kicker:"The stamp",tone:"var(--rust)",line:"Viral AI claims, checked against the manual."},
];

const STAMPS=[
  {label:"Works",tone:"var(--sea)",tilt:"-rotate-6"},
  {label:"Half-true",tone:"var(--amber)",tilt:"rotate-3"},
  {label:"Myth",tone:"var(--rust)",tilt:"-rotate-2"},
];

export default function DriftPage(){
  const year=new Date().getFullYear();
  return <AppShell active="drift">
    <JsonLd data={sectionGraph("/drift","WebPage")}/>
    <PageHero tone="amber" deep eyebrow="Sneak preview · Still Not Home · Coming to YouTube" title={<>Meet Drift.<br/><span className="text-inverse-muted">Still not home.</span></>}
      lede={<p>Sent back from 2045 to help with the AI years. Every time he packs to leave, real news keeps him here.</p>}
      note={<span>A real puppet with an AI voice. Pictures here are AI design renders, made before the puppet is built.</span>}
      visual={<div className="overflow-hidden rounded-[var(--radius-inner)] shadow-[inset_0_0_0_1px_rgba(255,255,255,.1)]">
        <Image src="/images/drift/drift-waist-up.webp" alt="Drift, an orange puppet with a white yarn crest and wide eyes, in a white spacesuit with the Frontier Drift patch, arms up mid-sentence" width={1376} height={768} priority sizes="(min-width: 1024px) 45vw, 100vw" className="h-auto w-full"/>
      </div>}/>

    <section aria-label="The show" className="card mt-2 grid gap-px overflow-hidden md:grid-cols-3">
      {SHOW.map((beat)=><div key={beat.kicker} className="flex flex-col gap-3 p-6 md:p-7" style={{"--kicker":beat.tone} as CSSProperties}>
        <p className="eyebrow kicker">{beat.kicker}</p>
        <p className="text-[19px] leading-7 tracking-[-.01em] text-ink text-balance">{beat.line}</p>
        {beat.kicker==="The stamp"&&<p aria-label="The stamps: works, half-true and myth" className="flex gap-2 pt-1">
          {STAMPS.map((stamp)=><span key={stamp.label} aria-hidden="true" className={`${stamp.tilt} inline-block shrink-0 rounded-md border-2 px-2 py-0.5 text-[11px] font-bold tracking-[.12em] uppercase`} style={{color:stamp.tone,borderColor:stamp.tone}}>{stamp.label}</span>)}
        </p>}
      </div>)}
    </section>

    <section aria-label="Ask Drift, and his desk clock" className="grid gap-2 pt-2 lg:grid-cols-[1.4fr_1fr]">
      <div className="card p-6 md:p-8"><AskDrift/></div>
      <div className="card flex flex-col justify-between gap-6 p-6 md:p-8">
        <div>
          <p className="eyebrow kicker [--kicker:var(--sea)]">On his desk</p>
          <h2 className="section-title mt-3">One face shows now. The other shows home.</h2>
        </div>
        <DeskClock year={year}/>
      </div>
    </section>

    <figure className="card mt-2 overflow-hidden">
      <Image src="/images/drift/drift-turnaround.webp" alt="Drift from the front, three-quarter, side and back: white spacesuit with charcoal panels, teal piping, a backpack with an antenna, and puffy white moon boots" width={1376} height={768} sizes="(min-width: 1280px) 1200px, 100vw" className="h-auto w-full"/>
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-5 py-4 md:px-7">
        <span className="section-title">A real puppet, made by hand.</span>
        <span className="meta">18 in. tall · hand and rods · orange fleece, white suit, moon boots · AI design render</span>
      </figcaption>
    </figure>

    <section id="follow" aria-labelledby="follow-title" className="pt-2 pb-4">
      <div className="accent-card flex flex-col gap-6 rounded-panel p-8 md:flex-row md:items-end md:justify-between md:p-10">
        <div>
          <p className="eyebrow !text-white/70">Episode one · coming soon</p>
          <h2 id="follow-title" className="display mt-3 max-w-xl text-[clamp(1.9rem,3.6vw,2.75rem)] leading-[1.05]">He&apos;s about to leave. Something&apos;s about to come up.</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {SOCIAL_PROFILES.map((site)=><a key={site.href} href={site.href} target="_blank" rel="noopener" className="rounded-[var(--radius-control)] bg-white/10 px-4 py-2 text-[14px] font-medium text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,.25)] hover:bg-white/20">
            {site.label}<span className="sr-only"> (opens in a new tab)</span>
          </a>)}
          <Link href="/news" className="rounded-[var(--radius-control)] px-4 py-2 text-[14px] font-medium text-white/85 hover:text-white">His news {"\u2192"}</Link>
        </div>
      </div>
    </section>
  </AppShell>;
}
