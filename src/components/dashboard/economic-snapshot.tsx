import type { SnapshotRow } from "@/lib/types/domain";

export function EconomicSnapshot({ rows }: { rows: SnapshotRow[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[900px] border-collapse text-left text-sm">
        <thead><tr className="border-y bg-surface hairline">{["Indicator", "Current", "7D / MoM", "3M", "12M", "Trend", "Impact"].map((h) => <th key={h} className="eyebrow py-3.5 pr-6 font-normal">{h}</th>)}</tr></thead>
        <tbody>{rows.map((row) => <tr key={row.indicator} className={`signal-${row.impact}-row border-b hairline transition-colors`}><td className="py-4 pl-3 pr-6 font-medium">{row.indicator}{row.source && <span className="ml-2 font-mono text-[10px] uppercase tracking-wider text-sea">{row.source} · {row.observedAt}</span>}</td><td className="py-4 pr-6 font-mono text-base">{row.current}</td><td className="py-4 pr-6 font-mono text-muted">{row.shortChange}</td><td className="py-4 pr-6 font-mono text-muted">{row.threeMonth}</td><td className="py-4 pr-6 font-mono text-muted">{row.twelveMonth}</td><td className={`py-4 pr-6 font-mono font-semibold uppercase tracking-wider ${row.impact}`}>{row.trend}</td><td className={`py-4 pr-3 font-mono text-lg font-semibold ${row.impact}`}>{row.impact === "positive" ? "+" : row.impact === "negative" ? "−" : "—"}</td></tr>)}</tbody>
      </table>
    </div>
  );
}
