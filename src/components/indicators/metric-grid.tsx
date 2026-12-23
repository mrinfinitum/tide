import type { MetricDatum } from "@/lib/types/domain";

const arrow = { up: "↑", down: "↓", flat: "→" } as const;

export function MetricGrid({ metrics, columns = 4 }: { metrics: MetricDatum[]; columns?: 3 | 4 }) {
  return (
    <div className={`grid sm:grid-cols-2 ${columns === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4"}`}>
      {metrics.map((m) => <article key={m.id} className={`signal-${m.tone} min-h-52 border-b border-r hairline p-5 transition-colors first:border-l`}>
        <div className="flex min-h-11 items-start justify-between gap-4">
          <div><p className="eyebrow text-ink">{m.label}</p>{m.freshness&&m.freshness!=="fresh"&&<p className={`mt-2 font-mono text-[11px] font-semibold uppercase tracking-wider ${m.freshness==="stale"?"text-rust":"text-muted"}`}>{m.freshness}</p>}</div>
          <span aria-hidden="true" className={`number -mt-3 shrink-0 leading-none ${m.direction === "flat" ? "text-3xl text-muted" : `text-5xl ${m.tone}`}`}>{arrow[m.direction]}</span>
        </div>
        <p className="number mt-4 text-5xl">{m.value}</p>
        <p className={`mt-4 font-mono text-sm font-semibold uppercase tracking-wider ${m.tone}`}>{m.trend}</p>
        {m.change && <p className="mt-3 font-mono text-sm text-muted">{m.change}</p>}
        {m.context && <p className="mt-3 text-sm leading-6 text-muted">{m.context}</p>}
        {m.source && <p className="mt-3 font-mono text-[11px] uppercase tracking-wider text-sea">{m.source} · {m.observedAt}</p>}
      </article>)}
    </div>
  );
}
