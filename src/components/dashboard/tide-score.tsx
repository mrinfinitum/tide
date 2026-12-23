import type { TideIndicator } from "@/lib/types/dashboard";

const arrow = { up: "↑", down: "↓", flat: "→" } as const;

export function TideScore({ tide, index }: { tide: TideIndicator; index: number }) {
  return (
    <article className={`signal-${tide.tone} flex min-h-64 flex-col justify-between border-b hairline p-5 py-7 transition-colors md:min-h-80 md:border-b-0 md:border-r`}>
      <div className="flex items-start justify-between">
        <p className="eyebrow"><span className="mr-3 text-line">0{index + 1}</span>{tide.label}</p>
        <span aria-hidden="true" className={`number -mt-3 leading-none ${tide.direction === "flat" ? "text-3xl text-muted" : `text-5xl ${tide.tone}`}`}>{arrow[tide.direction]}</span>
      </div>
      <div>
        <p className="number text-7xl md:text-6xl xl:text-8xl">{tide.score}</p>
        <p className={`mt-3 font-mono text-sm font-semibold uppercase tracking-[.14em] ${tide.tone}`}>{tide.state}</p>
      </div>
      <div className="text-sm leading-relaxed text-muted">
        {tide.change7d !== undefined && <p className="mb-2 font-mono text-ink">7D +{tide.change7d} · 30D +{tide.change30d}</p>}
        <p>{tide.detail}</p>
        {tide.source && <p className="mt-2 font-mono text-[11px] uppercase tracking-wider text-sea">{tide.source}</p>}
        {tide.scoreSource && <p className="mt-2 font-mono text-[11px] uppercase tracking-wider text-ink">{tide.scoreSource}{tide.scoreConfidence !== undefined ? ` · ${Math.round(tide.scoreConfidence*100)}% coverage` : ""}</p>}
      </div>
    </article>
  );
}
