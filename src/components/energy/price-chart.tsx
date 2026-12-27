"use client";
import {useEffect,useRef,useState,type PointerEvent} from "react";
import type {IndexPoint} from "@/lib/energy/power-bills";

// Household electricity against prices overall, both as an index on the first year, so one axis serves both. The
// electricity line carries the colour; overall prices are the dashed reference. Both lines are named at their ends,
// and hovering a year shows its figures, which also sit in the table beside the chart for keyboards and screen readers.
const signed=(n:number,digits=0)=>`${n>=0?"+":"−"}${Math.abs(n).toFixed(digits)}%`;

export function PriceChart({points}:{points:readonly IndexPoint[]}){
  const [active,setActive]=useState<number|null>(null);
  // Drawn at the width it is shown, so text stays at its real size on a phone instead of shrinking with the SVG.
  const box=useRef<HTMLDivElement>(null);
  const [W,setW]=useState(640);
  useEffect(()=>{
    const el=box.current;if(!el)return;
    const observer=new ResizeObserver(([entry])=>setW(Math.max(300,Math.round(entry.contentRect.width))));
    observer.observe(el);return ()=>observer.disconnect();
  },[]);
  const narrow=W<480;
  const H=narrow?220:260,PAD={left:44,right:narrow?108:118,top:16,bottom:30};
  const top=Math.ceil(Math.max(...points.map((p)=>Math.max(p.electricity,p.inflation)))/10)*10;
  const bottom=100;
  const x=(i:number)=>PAD.left+(i/(points.length-1))*(W-PAD.left-PAD.right);
  const y=(v:number)=>PAD.top+(1-(v-bottom)/(top-bottom))*(H-PAD.top-PAD.bottom);
  const line=(key:"electricity"|"inflation")=>points.map((p,i)=>`${i===0?"M":"L"}${x(i).toFixed(1)},${y(p[key]).toFixed(1)}`).join(" ");
  const ticks=Array.from({length:(top-bottom)/10+1},(_,i)=>bottom+i*10);
  const last=points.at(-1)!,first=points[0];
  const nearest=(event:PointerEvent<SVGRectElement>)=>{
    const box=event.currentTarget.ownerSVGElement!.getBoundingClientRect();
    const px=((event.clientX-box.left)/box.width)*W;
    let best=0;points.forEach((_,i)=>{if(Math.abs(x(i)-px)<Math.abs(x(best)-px))best=i;});
    setActive(best);
  };
  const point=active===null?null:points[active];
  // End labels: keep them apart if the lines finish close together.
  let eY=y(last.electricity),iY=y(last.inflation);
  if(Math.abs(eY-iY)<26){const mid=(eY+iY)/2;eY=mid-13;iY=mid+13;}
  return <div ref={box} className="relative">
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full overflow-visible" role="img"
      aria-label={`US household electricity price, ${first.year} to ${last.year}: up ${(last.electricity-100).toFixed(0)}%, against ${(last.inflation-100).toFixed(0)}% for consumer prices overall.`}>
      {ticks.map((t)=><g key={t}>
        <line x1={PAD.left} x2={W-PAD.right} y1={y(t)} y2={y(t)} className={t===bottom?"chart-baseline":"chart-grid"}/>
        <text x={PAD.left-8} y={y(t)+3.5} textAnchor="end" className="chart-tick">{t===bottom?"0%":`+${t-bottom}%`}</text>
      </g>)}
      {points.map((p,i)=>(!narrow||i%2===0||i===points.length-1)&&<text key={p.year} x={x(i)} y={H-PAD.bottom+19} textAnchor="middle" className="chart-tick">{p.year}</text>)}
      {point&&<line x1={x(active!)} x2={x(active!)} y1={PAD.top} y2={H-PAD.bottom} stroke="var(--line)" strokeWidth={1}/>}
      <path d={line("inflation")} fill="none" stroke="var(--muted)" strokeWidth={2} strokeDasharray="5 4" strokeLinecap="round" strokeLinejoin="round"/>
      <path d={line("electricity")} fill="none" stroke="var(--hue-1)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/>
      {points.map((p,i)=><circle key={p.year} cx={x(i)} cy={y(p.electricity)} r={active===i?5:4} fill="var(--hue-1)" stroke="var(--surface)" strokeWidth={2}/>)}
      {point&&<circle cx={x(active!)} cy={y(point.inflation)} r={4} fill="var(--surface)" stroke="var(--muted)" strokeWidth={2}/>}
      <text x={x(points.length-1)+10} y={eY+4} className="fill-[var(--ink)] text-[12px]">Electricity {signed(last.electricity-100)}</text>
      <text x={x(points.length-1)+10} y={iY+4} className="fill-[var(--muted)] text-[12px]">All prices {signed(last.inflation-100)}</text>
      <rect x={PAD.left-10} y={PAD.top} width={W-PAD.left-PAD.right+20} height={H-PAD.top-PAD.bottom} fill="transparent"
        onPointerMove={nearest} onPointerLeave={()=>setActive(null)}/>
    </svg>
    {point&&<div className="pointer-events-none absolute top-0 z-10 w-max -translate-x-1/2 rounded-[10px] border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-[12px] leading-5 shadow-sm"
      style={{left:`${(x(active!)/W)*100}%`}}>
      <p className="font-medium">{point.year}: {point.cents.toFixed(2)}¢ per kWh</p>
      {point.electricityYoY!==null&&point.inflationYoY!==null
        ?<p className="text-muted">Electricity {signed(point.electricityYoY,1)} · all prices {signed(point.inflationYoY,1)} on {point.year-1}</p>
        :<p className="text-muted">Base year</p>}
    </div>}
  </div>;
}
