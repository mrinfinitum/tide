import type {ThreatSnapshotPoint} from "@/lib/data/repositories/news";
import {formatDateTime} from "./format";

const WIDTH=800,HEIGHT=200;
/** Labelled gridlines on the 0–100 scale. */
const LEVELS=[0,25,50,75,100];

export function TrendLine({points}:{points:readonly ThreatSnapshotPoint[]}){
  const scored=points.filter((point):point is ThreatSnapshotPoint&{score:number}=>point.score!==null);
  if(scored.length<2)return <p className="card flex min-h-[12rem] items-center px-6 py-8 text-sm text-muted">The trend appears after the daily scoring job has stored at least two scored snapshots ({scored.length} so far).</p>;
  const first=new Date(scored[0].asOf).getTime(),last=new Date(scored.at(-1)!.asOf).getTime();
  const span=Math.max(1,last-first);
  const x=(point:ThreatSnapshotPoint)=>(new Date(point.asOf).getTime()-first)/span*WIDTH;
  const y=(score:number)=>HEIGHT-score/100*HEIGHT;
  const path=scored.map((point,index)=>`${index===0?"M":"L"}${x(point).toFixed(1)},${y(point.score).toFixed(1)}`).join(" ");
  const latest=scored.at(-1)!;
  return <figure className="card p-5 md:p-7">
    <div className="flex items-baseline justify-between gap-4">
      <p className="meta">Daily index, 0–100</p>
      <p className="meta">Last snapshot <span className="number ml-1 text-[22px] text-ink">{Math.round(latest.score)}</span></p>
    </div>
    {/* The line stretches to the card; labels stay in HTML so they never distort. */}
    <div className="mt-4 grid grid-cols-[2rem_1fr] gap-2">
      <div aria-hidden className="relative h-48">{LEVELS.map((level)=><span key={level} className="chart-tick absolute right-0 -translate-y-1/2" style={{top:`${100-level}%`}}>{level}</span>)}</div>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" className="h-48 w-full overflow-visible" role="img" aria-label={`Threat Index from ${scored[0].score} to ${latest.score} over ${scored.length} snapshots`}>
        <defs><linearGradient id="trend-accent" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="var(--accent-from)"/><stop offset="1" stopColor="var(--accent-to)"/></linearGradient></defs>
        {LEVELS.map((level)=><line key={level} x1={0} x2={WIDTH} y1={y(level)} y2={y(level)} className={level===0?"chart-baseline":"chart-grid"}/>)}
        <path d={path} fill="none" stroke="url(#trend-accent)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
      </svg>
    </div>
    <figcaption className="chart-tick mt-3 ml-10 flex justify-between gap-4"><span>{formatDateTime(scored[0].asOf)}</span><span>{scored.length} snapshots</span><span>{formatDateTime(latest.asOf)}</span></figcaption>
  </figure>;
}
