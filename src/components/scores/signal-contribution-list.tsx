import type { ScoreContribution } from "@/lib/types/domain";

export function SignalContributionList({ contributions }: { contributions: ScoreContribution[] }) {
  return <div className="mt-7"><p className="eyebrow mb-2 text-ink">Why this score</p>{contributions.map((item)=><div key={item.indicator} className={`signal-${item.contribution>0?"positive":item.contribution<0?"negative":"neutral"}-row grid grid-cols-[1fr_auto] gap-4 border-t hairline px-3 py-3 text-sm`}><div><p className="font-medium">{item.indicator}</p><p className="mt-1 text-xs leading-5 text-muted">{item.explanation}</p></div><div className={`font-mono font-semibold ${item.contribution>0?"positive":item.contribution<0?"negative":""}`}>{item.contribution>0?"+":""}{item.contribution}</div></div>)}</div>;
}
