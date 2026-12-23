import Link from "next/link";
import type {BeginnerBrief} from "@/lib/guidance/types";
import {sentenceCase} from "@/lib/ui/text";

const toneClass={positive:"text-sea",negative:"text-rust",neutral:"text-ink"} as const;
const dotClass={positive:"bg-sea",negative:"bg-rust",neutral:"bg-muted"} as const;

export function BeginnerBrief({brief}:{brief:BeginnerBrief}){
  return <section className="bg-surface px-6 py-10 md:px-10 md:py-14">
    <div className="grid gap-8 xl:grid-cols-[.8fr_1.5fr] xl:gap-12">
      <div>
        <p className="tag"><span aria-hidden className={`h-1.5 w-1.5 rounded-full ${dotClass[brief.tone]}`}/>Plain-English brief · {brief.topic}</p>
        <h2 className={`display mt-5 text-[clamp(2.25rem,4.2vw,3.75rem)] ${toneClass[brief.tone]}`}>{sentenceCase(brief.state)}</h2>
        <p className="mt-5 max-w-2xl text-base leading-7 text-muted">{brief.summary}</p>
        <div className="mt-7 flex flex-wrap gap-2"><Link href="/guide" className="pill pill-active">Open my guide ↗</Link><a href="#full-dashboard" className="pill text-muted">See the evidence ↓</a></div>
      </div>
      <div className="grid gap-2 md:grid-cols-3">
        <div className="card p-5"><p className="eyebrow !text-ink">What it means</p><p className="mt-3 text-sm leading-6 text-muted">{brief.meaning}</p></div>
        <div className="card p-5"><p className="eyebrow !text-ink">May favor</p><ul className="mt-3 space-y-2">{brief.mayFavor.map((item)=><li key={item} className="flex gap-2 text-sm leading-6"><span className="text-sea">→</span><span>{item}</span></li>)}</ul></div>
        <div className="card p-5"><p className="eyebrow !text-ink">Watch out</p><ul className="mt-3 space-y-2">{brief.watch.map((item)=><li key={item} className="flex gap-2 text-sm leading-6"><span className="text-rust">!</span><span>{item}</span></li>)}</ul></div>
      </div>
    </div>
  </section>;
}
