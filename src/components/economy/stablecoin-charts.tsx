import {sparkGeometry} from "@/lib/data/dashboard/sparklines";
import {usdCompact} from "@/lib/stablecoins/view";

const COIN_COLORS=["var(--hue-1)","var(--hue-3)","var(--hue-5)","var(--hue-2)","var(--hue-4)"];
export const coinColor=(index:number)=>COIN_COLORS[index%COIN_COLORS.length];
const dateLabel=(date:string)=>new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});

/** Total supply over the period given, with its first and last values labelled. Geometry comes from lib. */
export function SupplyChart({points,height=160}:{points:{date:string;value:number}[];height?:number}){
  const width=600;
  const geometry=sparkGeometry(points.map((p)=>p.value),width,height,6);
  if(!geometry||points.length<2)return <p className="text-sm text-inverse-muted">Not enough stored history to draw the chart yet.</p>;
  const first=points[0],last=points.at(-1)!;
  return <figure>
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="h-40 w-full overflow-visible" role="img" aria-label={`Stablecoin supply from ${usdCompact(first.value)} on ${dateLabel(first.date)} to ${usdCompact(last.value)} on ${dateLabel(last.date)}`}>
      <path d={`${geometry.d} L${width-6} ${height} L6 ${height} Z`} fill="var(--glow-a)" opacity={0.12}/>
      <path d={geometry.d} fill="none" stroke="var(--glow-a)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"/>
      <circle cx={geometry.end.x} cy={geometry.end.y} r={4} fill="#fff"/>
    </svg>
    <figcaption className="mono mt-2 flex justify-between text-[11px] text-inverse-muted"><span>{dateLabel(first.date)} · {usdCompact(first.value)}</span><span>{dateLabel(last.date)} · {usdCompact(last.value)}</span></figcaption>
  </figure>;
}

/** One bar split by share, with a legend. Shares are computed in lib/stablecoins/view.ts. */
export function ShareBar({items,label}:{items:{key:string;share:number}[];label:string}){
  return <figure>
    <div role="img" aria-label={`${label}: ${items.map((item)=>`${item.key} ${item.share.toFixed(1)}%`).join(", ")}`} className="flex h-3 w-full overflow-hidden rounded-full bg-chip">
      {items.map((item,i)=><span key={item.key} style={{width:`${item.share}%`,background:coinColor(i)}} className="h-full first:rounded-l-full last:rounded-r-full"/>)}
    </div>
    <figcaption aria-hidden className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px]">{items.map((item,i)=><span key={item.key} className="inline-flex items-center gap-2"><span className="h-2 w-2 rounded-full" style={{background:coinColor(i)}}/>{item.key} <span className="number text-muted">{item.share.toFixed(1)}%</span></span>)}</figcaption>
  </figure>;
}
