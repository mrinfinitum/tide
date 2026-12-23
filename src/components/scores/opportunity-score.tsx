import type { CompositeScoreView } from "@/lib/types/domain";

export function OpportunityScore({ score }: { score: CompositeScoreView | null }) {
  if(!score)return <section className="bg-inverse px-5 py-12 text-inverse-text md:px-10 md:py-16"><p className="eyebrow !text-inverse-muted">Bitcoin signal · Analytical classification</p><p className="mt-8 text-4xl tracking-[-.04em]">Score unavailable</p><p className="mt-4 max-w-2xl text-base leading-7 text-inverse-muted">The verified inputs do not currently meet the minimum coverage requirement. TIDE does not substitute mock values for a missing live score.</p></section>;
  return (
    <section className="grid gap-10 bg-inverse px-5 py-12 text-inverse-text md:grid-cols-[.65fr_1fr] md:px-10 md:py-16">
      <div>
        <p className="eyebrow !text-inverse-muted">Bitcoin signal · Analytical classification</p>
        <div className="mt-8 flex flex-wrap items-end gap-x-4 gap-y-2">
          <p className="number text-[clamp(5rem,12vw,10rem)] leading-none">{score.score}</p>
          <p className="mb-2 font-mono text-sm font-semibold uppercase tracking-[.14em] text-inverse-muted md:mb-4">Out of 100</p>
        </div>
        <p className="mt-4 font-mono text-base font-semibold uppercase tracking-[.16em] text-inverse-positive">{score.state}</p>
        <div className="mt-8 flex flex-wrap gap-6 font-mono text-sm text-inverse-muted">{score.isLive?<><span>LIVE v{score.version??1}</span><span>{Math.round((score.confidence??0)*100)}% COVERAGE</span>{score.timestamp&&<span>AS OF {score.timestamp.slice(0,10)}</span>}</>:<span>TYPED MOCK</span>}</div>
      </div>
      <div className="flex flex-col justify-between gap-10 md:border-l md:border-inverse-line md:pl-10">
        <p className="max-w-2xl text-xl leading-relaxed text-inverse-text md:text-2xl">{score.description}</p>
        <div>
          <p className="eyebrow !text-inverse-muted">Why this score</p>
          <div className="mt-4 grid grid-cols-2 gap-x-6 border-t border-inverse-line sm:grid-cols-3">
            {score.contributions.map((item) => <div key={item.indicator} className="flex justify-between border-b border-inverse-line py-3.5 text-sm"><span className="text-inverse-muted">{item.indicator}</span><span className={`font-mono font-semibold ${item.contribution > 0 ? "text-inverse-positive" : item.contribution < 0 ? "text-inverse-negative" : "text-inverse-muted"}`}>{item.contribution > 0 ? "+" : ""}{item.contribution}</span></div>)}
          </div>
          <p className="mt-5 text-[11px] uppercase tracking-wider text-inverse-muted">Not financial advice. Classification is based on transparent {score.isLive?"deterministic":"mock"} contributions.</p>
        </div>
      </div>
    </section>
  );
}
