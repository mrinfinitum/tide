import type {ThreatSnapshotPoint} from "@/lib/data/repositories/news";
import {THREAT_INDEX_CONFIG} from "@/lib/threat/engine";
import {TrendChart,type TrendPoint} from "./trend-chart";
import {formatDateTime} from "./format";

/** The stored daily snapshots as a line on the fixed 0–100 scale, over the index's own level bands, so a reader sees
 *  where each day sat (Elevated, High, Severe) as well as which way it moved. Every point is a stored snapshot with
 *  the level the scoring job saved; nothing is interpolated or recomputed here. */
export function TrendLine({points}:{points:readonly ThreatSnapshotPoint[]}){
  const scored:TrendPoint[]=points.flatMap((point)=>point.score===null?[]:[{asOf:point.asOf,score:point.score,level:point.level}]);
  if(scored.length<2)return <p className="card flex min-h-[12rem] items-center px-6 py-8 text-sm text-muted">The trend appears after the daily scoring job has stored at least two scored snapshots ({scored.length} so far).</p>;
  const first=scored[0],latest=scored.at(-1)!;
  const change=Math.round((latest.score-first.score)*10)/10;
  const since=new Date(first.asOf).toLocaleDateString("en-US",{month:"short",day:"numeric",timeZone:"UTC"});
  return <figure className="card p-5 md:p-7">
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div>
        <p className="meta">Latest snapshot</p>
        <p className="mt-1 flex items-baseline gap-2"><span className="number text-[40px] leading-none text-ink">{latest.score.toFixed(1)}</span><span className="text-[15px] font-medium text-ink">{latest.level}</span></p>
      </div>
      <p className="text-[14px] text-muted"><span className="font-medium text-ink">{change>0?"+":change<0?"−":"±"}{Math.abs(change).toFixed(1)}</span> since {since} · {scored.length} daily snapshots</p>
    </div>
    <TrendChart points={scored} levels={THREAT_INDEX_CONFIG.levels.map(({min,label})=>({min,label}))}/>
    <figcaption className="sr-only">Daily Threat Index snapshots, 0 to 100.</figcaption>
    <table className="sr-only"><thead><tr><th>Snapshot</th><th>Index</th><th>Level</th></tr></thead>
      <tbody>{scored.map((point)=><tr key={point.asOf}><td>{formatDateTime(point.asOf)}</td><td>{point.score.toFixed(1)}</td><td>{point.level}</td></tr>)}</tbody></table>
  </figure>;
}
