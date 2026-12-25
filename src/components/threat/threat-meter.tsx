import {buildMeter,type MeterLevel} from "@/lib/threat/meter";

const SIZE=320;
export const LEVEL_COLOR:Record<string,string>={Low:"#4fc4d6",Guarded:"#6f8cff",Elevated:"#a65cff",High:"#ff4fa3",Severe:"#ff3b4e"};

// compact: a smaller number and no band legend, for the home page tile. The level is still named in text.
export function ThreatMeter({score,levels,level,compact=false}:{score:number|null;levels:readonly MeterLevel[];level:string;compact?:boolean}){
  const meter=buildMeter(score,levels,{size:SIZE});
  const shown=score===null?"—":String(Math.round(score));
  return <figure className="relative mx-auto w-full max-w-[25rem]" aria-label={score===null?"Threat Index unavailable":`Threat Index ${shown} out of 100, ${level}`} role="img">
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="w-full overflow-visible" aria-hidden>
      {meter.segments.map((segment)=><path key={segment.index} d={segment.path}
        fill={segment.filled?LEVEL_COLOR[segment.level]??"var(--accent-from)":"rgba(255,255,255,.08)"}
        className={segment.filled?"meter-segment":undefined} style={segment.filled?{animationDelay:`${segment.index*45}ms`}:undefined}/>)}
      <text x={meter.ends.start.x} y={meter.ends.start.y} textAnchor="middle" className="fill-[var(--inverse-muted)] text-[10px] font-medium uppercase tracking-[.12em]">Low</text>
      <text x={meter.ends.end.x} y={meter.ends.end.y} textAnchor="middle" className="fill-[var(--inverse-muted)] text-[10px] font-medium uppercase tracking-[.12em]">Severe</text>
    </svg>
    <div className="absolute inset-0 flex flex-col items-center justify-center pb-4">
      <p className={`number leading-[.85] ${compact?"text-[clamp(2.6rem,15cqi,4.4rem)]":"text-[clamp(4.5rem,9vw,6.5rem)]"}`}>{shown}<span className="ml-1 align-top text-base font-medium tracking-[.06em] text-inverse-muted">/100</span></p>
      <p className={`font-medium tracking-[-.01em] ${compact?"mt-1.5 text-base":"mt-3 text-xl"}`} style={{color:score===null?undefined:LEVEL_COLOR[meter.activeLevel??""]}}>{level}</p>
    </div>
    <figcaption className="mt-2 flex flex-wrap justify-center gap-x-3 gap-y-1 text-[11px] text-inverse-muted">
      {compact?null:[...levels].sort((a,b)=>a.min-b.min).map((band)=><span key={band.label} className="flex items-center gap-1.5"><span aria-hidden className="h-2 w-2 rounded-full" style={{background:LEVEL_COLOR[band.label]}}/>{band.label} {band.min}+</span>)}
    </figcaption>
  </figure>;
}
