import Link from "next/link";
import type {BeginnerBrief} from "@/lib/guidance/types";

const toneClass={positive:"text-sea",negative:"text-rust",neutral:"text-ink"} as const;
const rowClass={positive:"signal-positive",negative:"signal-negative",neutral:"signal-neutral"} as const;

export function BeginnerBrief({brief}:{brief:BeginnerBrief}){
  return <section className={`${rowClass[brief.tone]} border-b hairline px-5 py-9 md:px-10 md:py-11`}>
    <div className="grid gap-8 xl:grid-cols-[.75fr_1.5fr] xl:gap-14">
      <div><p className="eyebrow">Plain-English brief · {brief.topic}</p><h2 className={`mt-4 text-[clamp(2rem,4vw,3.7rem)] font-medium uppercase leading-[.95] tracking-[-.055em] ${toneClass[brief.tone]}`}>{brief.state}</h2><p className="mt-5 max-w-2xl text-base leading-7 text-muted">{brief.summary}</p><div className="mt-6 flex flex-wrap gap-4"><Link href="/guide" className="bg-inverse px-4 py-2.5 font-mono text-[11px] font-semibold uppercase tracking-[.1em] text-inverse-text">Open my guide →</Link><a href="#full-dashboard" className="px-1 py-2.5 font-mono text-[11px] font-semibold uppercase tracking-[.1em] text-muted hover:text-ink">See the evidence ↓</a></div></div>
      <div className="grid border-t hairline md:grid-cols-3 md:border-l md:border-t-0">
        <div className="border-b hairline py-5 md:border-b-0 md:pl-6 md:pr-5"><p className="eyebrow text-ink">What it means</p><p className="mt-3 text-sm leading-6 text-muted">{brief.meaning}</p></div>
        <div className="border-b hairline py-5 md:border-b-0 md:border-l md:px-5"><p className="eyebrow text-ink">May favor</p><ul className="mt-3 space-y-2">{brief.mayFavor.map((item)=><li key={item} className="flex gap-2 text-sm leading-6"><span className="text-sea">→</span><span>{item}</span></li>)}</ul></div>
        <div className="py-5 md:border-l md:pl-5"><p className="eyebrow text-ink">Watch out</p><ul className="mt-3 space-y-2">{brief.watch.map((item)=><li key={item} className="flex gap-2 text-sm leading-6"><span className="text-rust">!</span><span>{item}</span></li>)}</ul></div>
      </div>
    </div>
  </section>;
}
