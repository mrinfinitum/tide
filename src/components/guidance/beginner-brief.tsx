import Link from "next/link";
import type {BeginnerBrief} from "@/lib/guidance/types";
import {sentenceCase} from "@/lib/ui/text";

// Tone colours the marks (the kicker dot, list markers); the words carry the meaning in ink.
const toneDot={positive:"var(--sea)",negative:"var(--rust)",neutral:"var(--muted)"} as const;

/** The short plain-English reading at the top of a signal page, with the evidence below it. */
export function BeginnerBrief({brief}:{brief:BeginnerBrief}){
  return <section aria-labelledby="brief-state" className="card px-6 py-8 md:px-10 md:py-10">
    <div className="grid gap-8 xl:grid-cols-[.8fr_1.5fr] xl:gap-12">
      <div>
        <p className="eyebrow kicker" style={{"--kicker":toneDot[brief.tone]} as React.CSSProperties}>Plain-English brief · {brief.topic}</p>
        <h2 id="brief-state" className="h-section mt-3">{sentenceCase(brief.state)}</h2>
        <p className="mt-4 max-w-2xl text-base leading-7 text-pretty text-muted">{brief.summary}</p>
        <div className="mt-6 flex flex-wrap gap-2"><Link href="/guide" className="pill pill-sm pill-active">Open my guide ↗</Link><a href="#full-dashboard" className="pill pill-sm text-muted hover:text-ink">See the evidence ↓</a></div>
      </div>
      <div className="grid gap-2 md:grid-cols-3">
        <div className="subcard p-5"><p className="eyebrow text-ink">What it means</p><p className="mt-3 text-sm leading-6 text-muted">{brief.meaning}</p></div>
        <div className="subcard p-5"><p className="eyebrow text-ink">May favor</p><ul className="mt-3 space-y-2">{brief.mayFavor.map((item)=><li key={item} className="flex gap-2 text-sm leading-6"><span aria-hidden className="text-sea">→</span><span>{item}</span></li>)}</ul></div>
        <div className="subcard p-5"><p className="eyebrow text-ink">Watch out</p><ul className="mt-3 space-y-2">{brief.watch.map((item)=><li key={item} className="flex gap-2 text-sm leading-6"><span aria-hidden className="text-rust">!</span><span>{item}</span></li>)}</ul></div>
      </div>
    </div>
  </section>;
}
