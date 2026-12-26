import type { Tone } from "@/lib/types/dashboard";

// Tone colours the kicker dot; the state is a word, in ink.
const dot = { positive: "var(--sea)", negative: "var(--rust)", neutral: "var(--muted)" } as const;

export function ScoreHero({ label, score, state, description, tone = "positive", confidence, version, children }: { label:string; score:number; state:string; description?:string; tone?:Tone; confidence?:number; version?:number; children?:React.ReactNode }) {
  return <section className="card grid gap-8 px-6 py-8 md:px-10 md:py-10 xl:grid-cols-[.7fr_1fr]">
    <div>
      <p className="eyebrow kicker" style={{"--kicker":dot[tone]} as React.CSSProperties}>{label}</p>
      <div className="mt-5 flex flex-wrap items-end gap-x-3 gap-y-2"><p className="number text-[clamp(4.5rem,8vw,7rem)] leading-[.8]">{score}</p><p className="eyebrow mb-1.5">/ 100</p></div>
      <p className="h-section mt-4">{state}</p>
      {confidence!==undefined&&<p className="eyebrow mt-4">Live v{version??1} · {Math.round(confidence*100)}% coverage</p>}
    </div>
    <div className="flex flex-col justify-end">{description && <p className="max-w-2xl text-lg leading-8 text-pretty text-muted">{description}</p>}{children}</div>
  </section>;
}
