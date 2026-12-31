"use client";
import {useEffect,useRef,useState,type PointerEvent} from "react";

export interface TrendPoint {asOf:string;score:number;level:string}

const shortDay=(iso:string)=>new Date(iso).toLocaleDateString("en-US",{month:"short",day:"numeric",timeZone:"UTC"});
const longDay=(iso:string)=>new Date(iso).toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric",timeZone:"UTC"});

/** The Threat Index line on its fixed 0–100 scale. Faint bands mark the index's levels (labelled at the right), one
 *  line in the accent with a dot per snapshot, the latest labelled, and a hover readout of any snapshot. Drawn at the
 *  card's real width so text and dots never stretch. */
export function TrendChart({points,levels}:{points:readonly TrendPoint[];levels:readonly {min:number;label:string}[]}){
  const box=useRef<HTMLDivElement>(null);
  const [W,setW]=useState(720);
  const [active,setActive]=useState<number|null>(null);
  useEffect(()=>{
    const el=box.current;if(!el)return;
    const observer=new ResizeObserver(([entry])=>setW(Math.max(280,Math.round(entry.contentRect.width))));
    observer.observe(el);return ()=>observer.disconnect();
  },[]);
  const narrow=W<520;
  const H=narrow?220:260,PAD={left:30,right:narrow?16:84,top:14,bottom:30};
  const first=Date.parse(points[0].asOf),span=Math.max(1,Date.parse(points.at(-1)!.asOf)-first);
  const x=(i:number)=>PAD.left+(Date.parse(points[i].asOf)-first)/span*(W-PAD.left-PAD.right);
  const y=(v:number)=>PAD.top+(1-v/100)*(H-PAD.top-PAD.bottom);
  const line=points.map((p,i)=>`${i===0?"M":"L"}${x(i).toFixed(1)},${y(p.score).toFixed(1)}`).join(" ");
  const area=`${line} L${x(points.length-1).toFixed(1)},${y(0)} L${x(0).toFixed(1)},${y(0)} Z`;
  // Bands from each level's floor to the next one up, alternating a faint fill so the levels read without color.
  const bands=[...levels].sort((a,b)=>a.min-b.min).map((level,i,all)=>({...level,max:all[i+1]?.min??100,shade:i%2===1}));
  // A date under every snapshot while they fit, then every few.
  const room=Math.max(1,Math.floor((W-PAD.left-PAD.right)/(narrow?56:72)));
  const step=Math.max(1,Math.ceil(points.length/room));
  const dateTicks=points.flatMap((_,i)=>(points.length-1-i)%step===0?[i]:[]);
  const nearest=(event:PointerEvent<SVGRectElement>)=>{
    const rect=event.currentTarget.ownerSVGElement!.getBoundingClientRect();
    const px=((event.clientX-rect.left)/rect.width)*W;
    let best=0;for(let i=1;i<points.length;i++)if(Math.abs(x(i)-px)<Math.abs(x(best)-px))best=i;
    setActive(best);
  };
  const last=points.length-1,point=active===null?null:points[active];
  return <div ref={box} className="relative mt-6">
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full overflow-visible" role="img" aria-label={`Threat Index, ${points.length} daily snapshots from ${points[0].score.toFixed(1)} to ${points[last].score.toFixed(1)}`}>
      <defs><linearGradient id="trend-area" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--accent-from)" stopOpacity=".1"/><stop offset="1" stopColor="var(--accent-from)" stopOpacity="0"/></linearGradient></defs>
      {bands.map((band)=><g key={band.label}>
        {band.shade&&<rect x={PAD.left} y={y(band.max)} width={W-PAD.left-PAD.right} height={y(band.min)-y(band.max)} fill="var(--muted)" opacity={.05}/>}
        {band.min>0&&<line x1={PAD.left} x2={W-PAD.right} y1={y(band.min)} y2={y(band.min)} className="chart-grid"/>}
        <text x={PAD.left-8} y={y(band.min)+3.5} textAnchor="end" className="chart-tick">{band.min}</text>
        {!narrow&&<text x={W-PAD.right+10} y={y((band.min+band.max)/2)+3.5} className="chart-tick">{band.label}</text>}
      </g>)}
      <text x={PAD.left-8} y={y(100)+3.5} textAnchor="end" className="chart-tick">100</text>
      <line x1={PAD.left} x2={W-PAD.right} y1={y(0)} y2={y(0)} className="chart-baseline"/>
      {dateTicks.map((i)=><text key={i} x={x(i)} y={H-PAD.bottom+20} textAnchor={i===0?"start":i===last?"end":"middle"} className="chart-tick">{shortDay(points[i].asOf)}</text>)}
      <path d={area} fill="url(#trend-area)"/>
      {point&&<line x1={x(active!)} x2={x(active!)} y1={PAD.top} y2={y(0)} stroke="var(--line)" strokeWidth={1}/>}
      <path d={line} fill="none" stroke="var(--accent-from)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/>
      {points.map((p,i)=><circle key={p.asOf} cx={x(i)} cy={y(p.score)} r={i===last||i===active?5:3.5} fill={i===last||i===active?"var(--accent-from)":"var(--surface)"} stroke={i===last||i===active?"var(--surface)":"var(--accent-from)"} strokeWidth={2}/>)}
      {active===null&&<text x={x(last)} y={y(points[last].score)-12} textAnchor="end" className="number" fontSize={13} fill="var(--ink)">{points[last].score.toFixed(1)}</text>}
      <rect x={PAD.left-12} y={PAD.top} width={W-PAD.left-PAD.right+24} height={H-PAD.top-PAD.bottom} fill="transparent" onPointerMove={nearest} onPointerLeave={()=>setActive(null)}/>
    </svg>
    {point&&<div className="pointer-events-none absolute top-0 z-10 w-max -translate-x-1/2 rounded-[10px] border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-[12px] leading-5 shadow-sm" style={{left:`${Math.min(85,Math.max(15,(x(active!)/W)*100))}%`}}>
      <p><span className="font-medium">{point.score.toFixed(1)}</span> <span className="text-muted">· {point.level}</span></p><p className="text-muted">{longDay(point.asOf)}</p>
    </div>}
  </div>;
}
