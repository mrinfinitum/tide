"use client";
import Image from "next/image";
import {useEffect,useState} from "react";
import {FORECAST_BASELINE_YEAR,horizonCountdown,timeUntil} from "@/lib/frontier/horizon-countdown";

// The forecast page's countdown to 2045, drawn as an instrument. The outer gauge runs from 1 January 2026 (the
// forecasts' baseline) to 1 January 2045, one tick a year, lit as far as today; the inner ring sweeps once a minute.
// Every figure is calendar arithmetic from the clock (horizon-countdown.ts): no estimate is shown. The server renders
// its own time; the visitor's clock takes over once the page is live.

const HORIZON=2045;
const TARGET=Date.UTC(HORIZON,0,1);
const START=Date.UTC(FORECAST_BASELINE_YEAR,0,1);
const SWEEP=300; // degrees of the gauge; the gap sits at the bottom
const C=200;

// Coordinates are rounded to hundredths: the server and the browser can differ in the last digits of Math.sin,
// which would make the drawing fail to hydrate.
const r2=(n:number)=>Math.round(n*100)/100;
const angle=(f:number)=>(-SWEEP/2+SWEEP*f)*Math.PI/180;
const polar=(r:number,radians:number)=>[r2(C+r*Math.sin(radians)),r2(C-r*Math.cos(radians))] as const;
const at=(r:number,f:number)=>polar(r,angle(f));
const arc=(r:number,f0:number,f1:number)=>{const [x0,y0]=at(r,f0),[x1,y1]=at(r,f1);return `M${x0} ${y0}A${r} ${r} 0 ${(f1-f0)*SWEEP>180?1:0} 1 ${x1} ${y1}`;};
const MINUTE_MARKS=Array.from({length:60},(_,i)=>{const a=i*6*Math.PI/180,[x1,y1]=polar(i%5===0?140:143,a),[x2,y2]=polar(146,a);return {i,x1,y1,x2,y2};});
const [SWEEP_X,SWEEP_Y]=polar(146,-.5);
const YEARS=Array.from({length:HORIZON-FORECAST_BASELINE_YEAR+1},(_,i)=>FORECAST_BASELINE_YEAR+i);
const yearFraction=(year:number)=>(Date.UTC(year,0,1)-START)/(TARGET-START);
const MARKED=new Set([2026,2030,2035,2045]);
const pad=(n:number,width=2)=>String(n).padStart(width,"0");

export function CountdownDial({initialNowMs,image}:{initialNowMs:number;image?:{src:string;alt:string}}){
  const [now,setNow]=useState(initialNowMs);
  const [sweepFrom,setSweepFrom]=useState<number|null>(null);
  useEffect(()=>{
    const tick=()=>setNow(Date.now());
    tick();
    setSweepFrom(new Date().getUTCSeconds()+new Date().getUTCMilliseconds()/1000);
    // Tick on the second boundary, so the clock and the sweep stay in step.
    let timer=window.setTimeout(function next(){tick();timer=window.setTimeout(next,1000-Date.now()%1000);},1000-Date.now()%1000);
    return ()=>window.clearTimeout(timer);
  },[]);

  const left=timeUntil(TARGET,now);
  const {elapsed}=horizonCountdown(HORIZON,now);
  const [hx,hy]=at(176,elapsed);
  const second=new Date(now).getUTCSeconds();

  return <div className="relative mx-auto aspect-square w-full max-w-[30rem] [container-type:inline-size]">
    {/* The disk: a 2045 concept image seen through a porthole, darkened so the figures read over it. */}
    {image&&<div className="absolute inset-[18%] overflow-hidden rounded-full ring-1 ring-white/10">
      <Image src={image.src} alt={image.alt} fill loading="eager" sizes="(min-width: 1024px) 28vw, 60vw" className="object-cover"/>
      <span aria-hidden className="absolute inset-0 bg-[radial-gradient(closest-side,rgba(10,8,5,.82),rgba(10,8,5,.6)_70%,rgba(10,8,5,.35))]"/>
    </div>}

    <svg aria-hidden viewBox="0 0 400 400" className="absolute inset-0 size-full overflow-visible">
      <defs>
        <linearGradient id="dial-amber" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#ff6a3d"/><stop offset="1" stopColor="#f2b33d"/></linearGradient>
        <filter id="dial-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>

      {/* Year ticks round the gauge, lit up to today; the forecast horizons are longer and named. */}
      {YEARS.map((year)=>{const f=yearFraction(year),big=MARKED.has(year),[x0,y0]=at(big?184:187,f),[x1,y1]=at(big?199:195,f);
        return <line key={year} x1={x0} y1={y0} x2={x1} y2={y1} strokeWidth={big?2:1.25} strokeLinecap="round" stroke={f<=elapsed?"#f2b33d":"rgba(255,255,255,.28)"}/>;})}
      {[...MARKED].map((year)=>{const [x,y]=at(161,yearFraction(year));
        return <text key={year} x={x} y={y} textAnchor="middle" dominantBaseline="middle" className="mono" fontSize="12" letterSpacing=".04em" fill={year===HORIZON?"#f2b33d":"rgba(255,255,255,.55)"}>{year}</text>;})}

      <path d={arc(176,0,1)} fill="none" stroke="rgba(255,255,255,.1)" strokeWidth="2" strokeLinecap="round"/>
      {elapsed>0&&<path d={arc(176,0,Math.max(elapsed,.004))} fill="none" stroke="url(#dial-amber)" strokeWidth="4" strokeLinecap="round" filter="url(#dial-glow)"/>}
      <circle cx={hx} cy={hy} r="11" fill="none" stroke="#f2b33d" strokeOpacity=".5" className="dial-pulse" style={{transformOrigin:`${hx}px ${hy}px`}}/>
      <circle cx={hx} cy={hy} r="4.5" fill="#fff4dc" filter="url(#dial-glow)"/>

      {/* The seconds ring: sixty marks and a sweep that goes round once a minute. */}
      <circle cx={C} cy={C} r="146" fill="none" stroke="rgba(255,255,255,.08)"/>
      {MINUTE_MARKS.map(({i,x1,y1,x2,y2})=><line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={i%5===0?"rgba(255,255,255,.4)":"rgba(255,255,255,.16)"} strokeWidth="1"/>)}
      <g className={sweepFrom===null?"":"dial-sweep"} style={{transformOrigin:"200px 200px",transform:`rotate(${second*6}deg)`,animationDelay:sweepFrom===null?undefined:`-${sweepFrom}s`}}>
        <path d={`M${SWEEP_X} ${SWEEP_Y}A146 146 0 0 1 ${C} ${C-146}`} fill="none" stroke="url(#dial-amber)" strokeOpacity=".55" strokeWidth="2"/>
        <circle cx={C} cy={C-146} r="3" fill="#f2b33d" filter="url(#dial-glow)"/>
      </g>

      <text x={C} y={C+178} textAnchor="middle" className="mono" fontSize="11" letterSpacing=".14em" fill="rgba(255,255,255,.55)">{(elapsed*100).toFixed(1)}% OF THE WAY</text>
    </svg>

    {/* The figures, sized to the dial so they fit the disk on a phone as on a desktop. */}
    <div aria-hidden className="absolute inset-0 grid place-items-center text-center">
      <div className="-mt-[2cqw]">
        <p className="eyebrow !text-[2.6cqw] !text-white/60">Time to {HORIZON}</p>
        <p className="number mt-[1.5cqw] text-[19cqw] leading-[.8] tracking-[-.05em] text-white">{left.years}<span className="ml-[1cqw] align-[.15em] text-[4.2cqw] tracking-normal text-white/60">{left.years===1?"year":"years"}</span></p>
        <p className="mono mt-[3cqw] text-[3.6cqw] tabular-nums text-white/85">{left.days} {left.days===1?"day":"days"}<span className="mx-[1.2cqw] text-white/35">·</span>{pad(left.hours)}:{pad(left.minutes)}:<span className="text-[#f2b33d]">{pad(left.seconds)}</span></p>
      </div>
    </div>
    <p className="sr-only">{left.done?`${HORIZON} has begun.`:`${left.years} years and ${left.days} days until 1 January ${HORIZON}, UTC. ${(elapsed*100).toFixed(1)}% of the time from 1 January ${FORECAST_BASELINE_YEAR} has passed.`}</p>
  </div>;
}
