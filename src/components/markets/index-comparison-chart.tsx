"use client";
import {useEffect,useMemo,useRef,useState} from "react";
import type {ChartPoint} from "@/lib/markets/ai-index-view";

// The drawing is as wide as its box, measured in the browser, so lines and the "100" label keep their real size on a
// phone instead of an 800-wide picture shrunk to a thin band. WIDTH is only the first, server-rendered guess.
const WIDTH=800,HEIGHT=256,PAD_X=8,PAD_TOP=16,PAD_BOTTOM=16;
const SERIES=[{key:"nasdaq100",label:"Nasdaq-100",color:"var(--series-a)",dash:undefined},{key:"sp500",label:"S&P 500",color:"var(--series-b)",dash:"6 5"}] as const;
const formatDate=(date:string)=>new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"});

export function IndexComparisonChart({nasdaq100,sp500,baseDate}:{nasdaq100:readonly ChartPoint[];sp500:readonly ChartPoint[];baseDate:string}){
  const [hover,setHover]=useState<number|null>(null);
  const [width,setWidth]=useState(WIDTH);
  const box=useRef<SVGSVGElement>(null);
  useEffect(()=>{const el=box.current;if(!el)return;const ro=new ResizeObserver(([entry])=>setWidth(Math.max(240,Math.round(entry.contentRect.width))));ro.observe(el);return()=>ro.disconnect();},[]);
  const geometry=useMemo(()=>{
    const dates=nasdaq100.map((point)=>point.date);
    const spByDate=new Map(sp500.map((point)=>[point.date,point.value]));
    const values=[...nasdaq100.map((point)=>point.value),...sp500.map((point)=>point.value)];
    const min=Math.min(...values,100),max=Math.max(...values,100);
    const pad=(max-min)*0.08||1;
    const lo=min-pad,hi=max+pad;
    const x=(index:number)=>PAD_X+index/Math.max(1,dates.length-1)*(width-2*PAD_X);
    const y=(value:number)=>PAD_TOP+(hi-value)/(hi-lo)*(HEIGHT-PAD_TOP-PAD_BOTTOM);
    const path=(series:"nasdaq100"|"sp500")=>dates.map((date,index)=>{const value=series==="nasdaq100"?nasdaq100[index].value:spByDate.get(date);return value===undefined?null:`${x(index).toFixed(1)},${y(value).toFixed(1)}`;}).filter(Boolean).map((point,index)=>`${index?"L":"M"}${point}`).join(" ");
    return {dates,spByDate,x,y,paths:{nasdaq100:path("nasdaq100"),sp500:path("sp500")}};
  },[nasdaq100,sp500,width]);
  const lastN=nasdaq100.at(-1),lastS=sp500.at(-1);
  const active=hover===null?null:{date:geometry.dates[hover],n:nasdaq100[hover]?.value,s:geometry.spByDate.get(geometry.dates[hover])};

  return <figure>
    <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
      {SERIES.map((series)=><span key={series.key} className="flex items-center gap-2"><svg width="22" height="6" aria-hidden><line x1="1" x2="21" y1="3" y2="3" stroke={series.color} strokeWidth="2" strokeDasharray={series.dash} strokeLinecap="round"/></svg>{series.label}</span>)}
      <span className="meta">Rebased to 100 on {formatDate(baseDate)}</span>
    </div>
    <div className="relative">
      <svg ref={box} viewBox={`0 0 ${width} ${HEIGHT}`} className="h-64 w-full touch-none" role="img" aria-label={`Nasdaq-100 ${lastN?.value} versus S&P 500 ${lastS?.value}, both rebased to 100 on ${formatDate(baseDate)}`}
        onPointerMove={(event)=>{const rect=event.currentTarget.getBoundingClientRect();const ratio=(event.clientX-rect.left)/rect.width;setHover(Math.max(0,Math.min(geometry.dates.length-1,Math.round(ratio*(geometry.dates.length-1)))));}}
        onPointerLeave={()=>setHover(null)}>
        <line x1={0} x2={width} y1={geometry.y(100)} y2={geometry.y(100)} className="chart-grid"/>
        <text x={width-4} y={geometry.y(100)-6} textAnchor="end" className="chart-tick">100</text>
        {SERIES.map((series)=><path key={series.key} d={geometry.paths[series.key]} fill="none" stroke={series.color} strokeWidth={2} strokeDasharray={series.dash} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>)}
        {hover!==null&&<g><line x1={geometry.x(hover)} x2={geometry.x(hover)} y1={PAD_TOP} y2={HEIGHT-PAD_BOTTOM} stroke="var(--muted)" strokeWidth={1} vectorEffect="non-scaling-stroke"/>
          {active?.n!==undefined&&<circle cx={geometry.x(hover)} cy={geometry.y(active.n)} r={4.5} fill="var(--series-a)" stroke="var(--raised)" strokeWidth={2}/>}
          {active?.s!==undefined&&<circle cx={geometry.x(hover)} cy={geometry.y(active.s)} r={4.5} fill="var(--series-b)" stroke="var(--raised)" strokeWidth={2}/>}</g>}
      </svg>
      {active&&hover!==null&&<div className="pointer-events-none absolute top-0 rounded-control bg-surface px-3 py-2 text-xs shadow-lg ring-1 ring-[var(--line)]" style={{left:`${Math.min(78,Math.max(0,hover/Math.max(1,geometry.dates.length-1)*100-8))}%`}}>
        <p className="text-muted">{formatDate(active.date)}</p>
        {active.n!==undefined&&<p className="mt-1">Nasdaq-100 <span className="number">{active.n.toFixed(1)}</span></p>}
        {active.s!==undefined&&<p>S&amp;P 500 <span className="number">{active.s.toFixed(1)}</span></p>}
      </div>}
    </div>
    <figcaption className="chart-tick mt-2 flex justify-between"><span>{formatDate(baseDate)}</span><span>{lastN?formatDate(lastN.date):""}</span></figcaption>
  </figure>;
}
