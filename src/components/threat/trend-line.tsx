import type {ThreatSnapshotPoint} from "@/lib/data/repositories/news";
import {formatDateTime} from "./format";

const WIDTH=800,HEIGHT=160,PAD=8;

export function TrendLine({points}:{points:readonly ThreatSnapshotPoint[]}){
  const scored=points.filter((point):point is ThreatSnapshotPoint&{score:number}=>point.score!==null);
  if(scored.length<2)return <p className="card px-6 py-8 text-sm text-muted">The trend appears after the daily scoring job has stored at least two scored snapshots ({scored.length} so far).</p>;
  const first=new Date(scored[0].asOf).getTime(),last=new Date(scored.at(-1)!.asOf).getTime();
  const span=Math.max(1,last-first);
  const path=scored.map((point,index)=>{const x=PAD+(new Date(point.asOf).getTime()-first)/span*(WIDTH-2*PAD);const y=HEIGHT-PAD-point.score/100*(HEIGHT-2*PAD);return `${index===0?"M":"L"}${x.toFixed(1)},${y.toFixed(1)}`;}).join(" ");
  return <figure>
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="h-48 w-full" role="img" aria-label={`Threat Index from ${scored[0].score} to ${scored.at(-1)!.score}`}>
      <defs><linearGradient id="trend-accent" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="var(--accent-from)"/><stop offset="1" stopColor="var(--accent-to)"/></linearGradient></defs>
      {[20,40,60,80].map((level)=><line key={level} x1={0} x2={WIDTH} y1={HEIGHT-PAD-level/100*(HEIGHT-2*PAD)} y2={HEIGHT-PAD-level/100*(HEIGHT-2*PAD)} stroke="var(--line)" strokeDasharray="2 6"/>)}
      <path d={path} fill="none" stroke="url(#trend-accent)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
    </svg>
    <figcaption className="eyebrow mt-2 flex justify-between"><span>{formatDateTime(scored[0].asOf)}</span><span>{scored.length} snapshots</span><span>{formatDateTime(scored.at(-1)!.asOf)}</span></figcaption>
  </figure>;
}
