import type {MixView} from "@/lib/energy/electricity-mix";
import {gaugeNotches,type GridUse} from "@/lib/energy/grid";
import {buildMeter} from "@/lib/threat/meter";

// The Energy hero's gauge, drawn as notches like the Threat Index meter. The notches in use show how much of the US
// grid's capacity was in use in the newest month (lib/energy/grid.ts); their colors split that share by where US power
// came from in the latest year of the mix (lib/energy/electricity-mix.ts). The number in the middle, the key and the
// caption carry every value; the notches only draw them. The source, the 12-month high and the note that this is a
// monthly average sit in the Energy page's sources line (gridSourceNote), so the header stays as short as the others.
const SIZE=320,NOTCHES=40;
const fmtMonth=(date:string)=>new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US",{month:"short",year:"numeric",timeZone:"UTC"});
const partColor=(part:{hue:string|null;shade:number|null})=>part.hue?`var(--${part.hue})`:`rgba(255,255,255,${part.shade??0.4})`;
const partLabel=(key:string,label:string)=>key==="other"?"Bio & other":label;

/** The gauge's fine print, for the page's sources line: what the reading is, its 12-month high and where it comes from. */
export function gridSourceNote(grid:GridUse|null):string{
  if(!grid)return "";
  return `Grid in use: ${grid.source} (Federal Reserve), a monthly average, so peak hours run higher; 12-month high ${grid.high.value.toFixed(1)}% (${fmtMonth(grid.high.observationDate)}). Electricity mix: Ember via Our World in Data. `;
}

export function GridGauge({grid,mix}:{grid:GridUse|null;mix:MixView}){
  if(!grid)return <div className="hero-inset"><p className="text-[15px] leading-7 text-inverse-muted">Grid utilization has no stored reading yet. It arrives with the daily FRED fetch.</p></div>;
  const meter=buildMeter(grid.percent,[{min:0,label:""}],{size:SIZE,segments:NOTCHES,gap:1.6});
  const notches=gaugeNotches(grid.percent,mix.parts,NOTCHES);
  const color=new Map(mix.parts.map((part)=>[part.key,partColor(part)]));
  const change=grid.yearChange;
  return <figure className="mx-auto w-full max-w-[19rem]">
    <div className="relative" role="img" aria-label={`${grid.percent.toFixed(1)} percent of US grid capacity was in use in ${fmtMonth(grid.observedAt)}. US power in ${mix.year}: ${mix.parts.map((part)=>`${partLabel(part.key,part.label)} ${part.share.toFixed(1)}%`).join(", ")}.`}>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="w-full overflow-visible" aria-hidden>
        {meter.segments.map((segment)=>{const notch=notches[segment.index];return <path key={segment.index} d={segment.path}
          fill={notch.filled?color.get(notch.part??"")??"rgba(255,255,255,.4)":"rgba(255,255,255,.08)"}
          className={notch.filled?"meter-segment":undefined} style={notch.filled?{animationDelay:`${segment.index*25}ms`}:undefined}/>;})}
        <text x={meter.ends.start.x} y={meter.ends.start.y} textAnchor="middle" className="fill-[var(--inverse-muted)] text-[10px] font-medium uppercase tracking-[.12em]">0%</text>
        <text x={meter.ends.end.x} y={meter.ends.end.y} textAnchor="middle" className="fill-[var(--inverse-muted)] text-[10px] font-medium uppercase tracking-[.12em]">100%</text>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center pb-4">
        <p className="text-[10px] font-medium uppercase tracking-[.14em] text-inverse-muted">Grid in use</p>
        <p className="number mt-2 text-[clamp(3rem,6vw,4.3rem)] leading-[.85]">{grid.percent.toFixed(1)}<span className="ml-1 align-top text-base font-medium tracking-[.06em] text-inverse-muted">%</span></p>
        <p className="mt-2 text-[14px] text-inverse-muted">{grid.headroom.toFixed(1)}% spare</p>
      </div>
    </div>
    <ul className="mt-3 flex flex-wrap justify-center gap-x-3.5 gap-y-1.5 text-[12px] text-inverse-muted">
      {mix.parts.map((part)=><li key={part.key} className="flex items-center gap-1.5"><span aria-hidden className="h-2 w-2 rounded-full" style={{background:partColor(part)}}/>{partLabel(part.key,part.label)} <span className="number text-inverse-text">{part.share.toFixed(part.share<10?1:0)}%</span></li>)}
    </ul>
    <figcaption className="mt-3 text-center text-[13px] leading-5 text-inverse-muted">
      US grid capacity in use, {fmtMonth(grid.observedAt)}{grid.stale&&<span className="!text-[#ff8a9a]"> · stale</span>} · {change===null?"no year-ago month":`${change>=0?"+":"−"}${Math.abs(change).toFixed(1)} pts on a year ago`}. Colors: where US power came from in {mix.year}.
    </figcaption>
  </figure>;
}
