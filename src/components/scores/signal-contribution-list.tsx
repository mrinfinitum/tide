import type { ScoreContribution } from "@/lib/types/domain";

export function SignalContributionList({ contributions }: { contributions: ScoreContribution[] }) {
  return <div className="mt-7"><p className="eyebrow mb-3 !text-ink">Why this score</p><div className="grid gap-1.5">{contributions.map((item)=><div key={item.indicator} className="card grid grid-cols-[1fr_auto] gap-4 !rounded-xl px-4 py-3 text-sm"><div><p className="font-medium">{item.indicator}</p><p className="mt-1 text-xs leading-5 text-muted">{item.explanation}</p></div><div className={`number text-xl ${item.contribution>0?"positive":item.contribution<0?"negative":"text-muted"}`}>{item.contribution>0?"+":""}{item.contribution}</div></div>)}</div></div>;
}
