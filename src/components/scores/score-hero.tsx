import type { Tone } from "@/lib/types/dashboard";

const dot = { positive: "bg-sea", negative: "bg-rust", neutral: "bg-muted" } as const;

export function ScoreHero({ label, score, state, description, tone = "positive", confidence, version, children }: { label:string; score:number; state:string; description?:string; tone?:Tone; confidence?:number; version?:number; children?:React.ReactNode }) {
  return <section className="grid gap-8 rounded-[28px] bg-surface px-6 py-10 md:px-10 md:py-14 xl:grid-cols-[.7fr_1fr]">
    <div>
      <p className="tag"><span aria-hidden className={`h-1.5 w-1.5 rounded-full ${dot[tone]}`}/>{label}</p>
      <div className="mt-6 flex flex-wrap items-end gap-x-3 gap-y-2"><p className="number text-[clamp(5.5rem,10vw,8.5rem)] leading-[.8]">{score}</p><p className="mb-2 text-sm font-medium uppercase tracking-[.09em] text-muted">/ 100</p></div>
      <p className={`display mt-4 text-[clamp(1.75rem,3vw,2.5rem)] ${tone}`}>{state}</p>
      {confidence!==undefined&&<p className="eyebrow mt-4">Live v{version??1} · {Math.round(confidence*100)}% coverage</p>}
    </div>
    <div className="flex flex-col justify-end">{description && <p className="max-w-2xl text-lg leading-8 text-muted">{description}</p>}{children}</div>
  </section>;
}
