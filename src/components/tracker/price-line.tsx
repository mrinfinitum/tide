"use client";
import {useEffect,useRef,useState,type PointerEvent} from "react";
import type {PricePoint} from "@/lib/markets/price-history";

// One price over a year: a single line in the entity's group hue, a few dollar gridlines, month ticks, and a hover
// readout of any day. The card around it gives the same figures as text and a monthly table.
const usd=(v:number,compact=false)=>new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",notation:compact?"compact":"standard",maximumFractionDigits:compact?1:v<10?4:2}).format(v);
const day=(iso:string)=>new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});
const month=(iso:string)=>new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB",{month:"short",timeZone:"UTC"});

function niceTicks(min:number,max:number,count=4){
  const raw=(max-min)/count,mag=10**Math.floor(Math.log10(raw)),step=[1,2,2.5,5,10].map((m)=>m*mag).find((s)=>s>=raw)!;
  const start=Math.floor(min/step)*step,ticks:number[]=[];
  for(let t=start;t<=max+step*0.001;t+=step)ticks.push(t);
  if(ticks.at(-1)!<max)ticks.push(ticks.at(-1)!+step);
  return ticks;
}

export function PriceLine({points,label}:{points:readonly PricePoint[];label:string}){
  const [active,setActive]=useState<number|null>(null);
  const box=useRef<HTMLDivElement>(null);
  const [W,setW]=useState(640);
  useEffect(()=>{
    const el=box.current;if(!el)return;
    const observer=new ResizeObserver(([entry])=>setW(Math.max(280,Math.round(entry.contentRect.width))));
    observer.observe(el);return ()=>observer.disconnect();
  },[]);
  const H=W<480?200:240,PAD={left:56,right:12,top:12,bottom:28};
  const prices=points.map((p)=>p.price);
  const ticks=niceTicks(Math.min(...prices),Math.max(...prices));
  const lo=ticks[0],hi=ticks.at(-1)!;
  const x=(i:number)=>PAD.left+(i/Math.max(1,points.length-1))*(W-PAD.left-PAD.right);
  const y=(v:number)=>PAD.top+(1-(v-lo)/(hi-lo))*(H-PAD.top-PAD.bottom);
  const path=points.map((p,i)=>`${i===0?"M":"L"}${x(i).toFixed(1)},${y(p.price).toFixed(1)}`).join(" ");
  // A tick at the first of every second month (every third on a phone).
  const every=W<480?3:2;
  const monthTicks=points.flatMap((p,i)=>p.date.endsWith("-01")&&Number(p.date.slice(5,7))%every===1%every?[i]:[]);
  const nearest=(event:PointerEvent<SVGRectElement>)=>{
    const rect=event.currentTarget.ownerSVGElement!.getBoundingClientRect();
    const px=((event.clientX-rect.left)/rect.width)*W;
    setActive(Math.max(0,Math.min(points.length-1,Math.round((px-PAD.left)/(W-PAD.left-PAD.right)*(points.length-1)))));
  };
  const point=active===null?null:points[active];
  return <div ref={box} className="relative">
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full overflow-visible" role="img" aria-label={label}>
      {ticks.map((t,i)=><g key={t}>
        <line x1={PAD.left} x2={W-PAD.right} y1={y(t)} y2={y(t)} className={i===0?"chart-baseline":"chart-grid"}/>
        <text x={PAD.left-8} y={y(t)+3.5} textAnchor="end" className="chart-tick">{usd(t,true)}</text>
      </g>)}
      {monthTicks.map((i)=><text key={i} x={x(i)} y={H-PAD.bottom+19} textAnchor="middle" className="chart-tick">{month(points[i].date)}</text>)}
      {point&&<line x1={x(active!)} x2={x(active!)} y1={PAD.top} y2={H-PAD.bottom} stroke="var(--line)" strokeWidth={1}/>}
      <path d={path} fill="none" stroke="var(--hue)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx={x(points.length-1)} cy={y(points.at(-1)!.price)} r={4} fill="var(--hue)" stroke="var(--surface)" strokeWidth={2}/>
      {point&&<circle cx={x(active!)} cy={y(point.price)} r={5} fill="var(--hue)" stroke="var(--surface)" strokeWidth={2}/>}
      <rect x={PAD.left} y={PAD.top} width={W-PAD.left-PAD.right} height={H-PAD.top-PAD.bottom} fill="transparent" onPointerMove={nearest} onPointerLeave={()=>setActive(null)}/>
    </svg>
    {point&&<div className="pointer-events-none absolute top-0 z-10 w-max -translate-x-1/2 rounded-[10px] border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-[12px] leading-5 shadow-sm" style={{left:`${Math.min(85,Math.max(15,(x(active!)/W)*100))}%`}}>
      <p className="font-medium">{usd(point.price)}</p><p className="text-muted">{day(point.date)}</p>
    </div>}
  </div>;
}
