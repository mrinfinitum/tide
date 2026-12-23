import type { FlowDatum } from "@/lib/types/domain";

const arrow = { up: "↑", down: "↓", flat: "→" } as const;

export function MoneyFlow({ flows }: { flows: FlowDatum[] }) {
  return (
    <div className="grid border-y hairline sm:grid-cols-3 lg:grid-cols-6">
      {flows.map((flow) => (
        <article key={flow.id} className={`signal-${flow.tone} relative min-h-48 border-b hairline p-5 transition-colors sm:border-r lg:border-b-0 ${flow.leader ? "outline outline-1 -outline-offset-1 outline-sea" : ""}`}>
          <p className="eyebrow text-ink">{flow.label}</p>
          <p className={`number mt-6 text-7xl font-medium leading-none ${flow.momentum==="Unavailable"?"text-muted":flow.tone}`}>{flow.momentum==="Unavailable"?"—":arrow[flow.direction]}{flow.momentum!=="Unavailable"&&flow.strength === 2 && arrow[flow.direction]}</p>
          <p className={`mt-4 font-mono text-sm font-semibold uppercase tracking-[.13em] ${flow.momentum==="Unavailable"?"text-muted":flow.tone}`}>{flow.momentum}</p>
          <p className="mt-3 font-mono text-[11px] uppercase tracking-wider text-muted">{flow.isLive?`${flow.confidence}% confidence`:`${flow.confidence}% coverage`}</p>
          {flow.leader && <span className="absolute right-4 top-4 font-mono text-[11px] font-semibold uppercase tracking-widest text-sea">Leading</span>}
        </article>
      ))}
    </div>
  );
}
