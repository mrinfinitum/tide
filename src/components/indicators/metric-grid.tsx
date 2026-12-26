import type { MetricDatum } from "@/lib/types/domain";
import { Sparkline } from "./sparkline";

const arrow = { up: "↑", down: "↓", flat: "→" } as const;
const dot = { positive: "bg-sea", negative: "bg-rust", neutral: "bg-muted" } as const;

export function MetricGrid({ metrics, columns = 4 }: { metrics: MetricDatum[]; columns?: 3 | 4 }) {
  return (
    <div className={`grid gap-2 sm:grid-cols-2 ${columns === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4"}`}>
      {metrics.map((m) => <article key={m.id} className="card flex min-h-52 flex-col p-5">
        <div className="flex min-h-11 items-start justify-between gap-4">
          <div><p className="flex items-center gap-2 text-[15px] leading-snug font-medium tracking-[-.01em]"><span aria-hidden className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot[m.tone]}`}/>{m.label}</p>{m.freshness&&m.freshness!=="fresh"&&<p className={`eyebrow mt-2 ${m.freshness==="stale"?"!text-rust":""}`}>{m.freshness}</p>}</div>
          <span aria-hidden="true" className={`number -mt-1 shrink-0 leading-none ${m.direction === "flat" ? "text-xl text-muted" : `text-2xl ${m.tone}`}`}>{arrow[m.direction]}</span>
        </div>
        <p className="number mt-5 text-4xl">{m.value}</p>
        {m.spark && <Sparkline spark={m.spark} className="mt-3"/>}
        <p className={`mt-3 text-sm font-medium ${m.tone}`}>{m.trend}</p>
        {m.change && <p className="mt-2 font-mono text-[13px] text-muted">{m.change}</p>}
        {m.context && <p className="mt-3 text-sm leading-6 text-muted">{m.context}</p>}
        {m.source ? <p className="eyebrow mt-auto pt-4">{m.source} · {m.observedAt}</p>
          // No source means no live observation reached this card: say so rather than let a seed value pass as live.
          : <p className="eyebrow mt-auto pt-4 text-rust" title="No stored observation with a source and date backs this value">No live source · not verified</p>}
      </article>)}
    </div>
  );
}
