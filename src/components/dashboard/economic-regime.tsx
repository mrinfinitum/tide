import type { TodayDashboard } from "@/lib/types/dashboard";

export function EconomicRegime({ regime, asOf, dataStatus }: Pick<TodayDashboard, "regime" | "asOf" | "dataStatus">) {
  return (
    <section className="grid gap-10 border-b bg-surface hairline px-5 py-12 md:grid-cols-[1fr_auto] md:px-10 md:py-20">
      <div>
        <p className="eyebrow mb-7">Economic tide · {asOf}</p>
        <h1 className="max-w-5xl text-[clamp(3rem,8vw,8.5rem)] font-medium uppercase leading-[.82] tracking-[-.085em]">{regime.label}</h1>
        <p className="mt-8 max-w-2xl text-lg leading-relaxed text-muted md:text-xl">{regime.description}</p>
        {dataStatus && <p className="eyebrow mt-6 text-ink">{dataStatus}</p>}
      </div>
      <div className="flex flex-wrap items-end gap-7 md:pb-1">
        {regime.score!==undefined&&<div className="min-w-28 border-l hairline pl-5"><p className="eyebrow">Tide score</p><p className="number mt-2 text-5xl leading-none">{regime.score}</p><p className="mt-2 font-mono text-xs font-semibold uppercase tracking-[.14em] text-muted">Out of 100</p>{regime.isLive&&<p className="eyebrow mt-3 text-ink">Live v{regime.version??1}</p>}</div>}
        <div className="min-w-32 border-l hairline pl-5">
          <p className="eyebrow">Confidence</p>
          <p className="number mt-2 text-5xl">{regime.confidence}<span className="text-xl text-muted">%</span></p>
        </div>
      </div>
    </section>
  );
}
