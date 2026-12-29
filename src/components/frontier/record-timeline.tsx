import Link from "next/link";
import {PHONE_TIMELINE_VIEW,TIER_HEIGHT,type TimelineView} from "@/lib/frontier/records-insights";
import {readableDate,taxonomyLabel} from "@/lib/frontier/presentation";
import {TimelineZoom} from "./timeline-zoom";

// Highest first, as the plot reads from the top.
const TIERS=[{key:"T3-systemic-shock",label:"Systemic shock",dot:"size-3"},{key:"T2-cascade",label:"Cascade",dot:"size-2.5"},{key:"T1-incident",label:"Incident",dot:"size-2"}] as const;
const stem=(tier:string)=>`${Math.round((TIER_HEIGHT[tier]??.3)*100)}%`;
const dotSize=(tier:string)=>TIERS.find((t)=>t.key===tier)?.dot??"size-2";
/** Which year labels fit: a label is left out when it would sit within 12% of the last one shown (the narrowed early
 *  years in All), except the dashed split, which always keeps its label. Its tick mark stays either way. */
function labelled(ticks:readonly {x:number;dashed?:boolean}[]):Set<number>{
  const shown=new Set<number>();
  let last=-1;
  for(const tick of [...ticks].sort((a,b)=>a.x-b.x)){
    if(tick.dashed||tick.x-last>=.12){shown.add(tick.x);last=tick.x;}
  }
  return shown;
}

/**
 * Every verified incident on one line, placed by the date it happened. Severity is drawn twice, as stem height and as
 * dot size, and named on the left, so it never rests on color. Each head links to its record and shows its id, date
 * and title on hover or focus. Real incidents only: no scenarios or projections. Zoom buttons switch between the last
 * 6, 12 and 24 months and the whole range; every screen starts on the last two years, the owner's default for now.
 */
export function RecordTimeline({views,version}:{views:TimelineView[];version:string}){
  const all=views.find((view)=>view.key==="all");
  return <figure className="w-full">
    <figcaption className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
      <span className="text-[10.5px] font-medium uppercase tracking-[.14em] text-inverse-muted">Every incident on one line</span>
      <span className="mono text-[11px] text-inverse-muted">higher = more severe</span>
    </figcaption>
    <TimelineZoom phoneDefault={PHONE_TIMELINE_VIEW} wideDefault={PHONE_TIMELINE_VIEW} panels={views.map((view)=>({key:view.key,label:view.label,count:view.count,node:<Plot view={view} version={version}/>}))}/>
    <p className="mt-4 border-t border-white/10 pt-3 text-[12px] leading-5 text-inverse-muted">Height and dot size show severity. Windows end today.{all?.split&&(all.narrower??1)>1?` In All, years before ${all.split.year} (left of the dashed line) are drawn about ${all.narrower}× narrower.`:""} Select a dot to open its record.</p>
  </figure>;
}

function Plot({view,version}:{view:TimelineView;version:string}){
  const withLabel=labelled(view.ticks);
  return <div className="mt-5 grid grid-cols-[auto_1fr] gap-x-3">
    {/* Tier names, level with their guide lines. */}
    <div aria-hidden className="relative h-48 w-[5.5rem] max-sm:w-14">{TIERS.map((tier)=><span key={tier.key} className="absolute right-0 translate-y-1/2 text-right text-[10px] leading-none tracking-[.02em] text-inverse-muted max-sm:text-[9px]" style={{bottom:stem(tier.key)}}>{tier.label}</span>)}</div>
    <div>
      <div className="relative h-48 border-b border-white/30">
        {TIERS.map((tier)=><div key={tier.key} aria-hidden className="absolute inset-x-0 border-t border-white/[.07]" style={{bottom:stem(tier.key)}}/>)}
        <div aria-hidden className="absolute inset-y-0 left-2 right-2">{view.ticks.filter((tick)=>tick.dashed).map((tick)=><div key={tick.x} className="absolute inset-y-0 border-l border-dashed border-white/25" style={{left:`${tick.x*100}%`}}/>)}</div>
        <div className="absolute inset-y-0 left-2 right-2">{view.marks.map((mark)=><div key={mark.id} className="absolute inset-y-0" style={{left:`${mark.x*100}%`}}>
          <Link href={`/records/${mark.id}`} aria-label={`${mark.id}, ${readableDate(mark.date)}, ${taxonomyLabel(version,mark.tier)}: ${mark.title}`}
            className="group absolute bottom-0 flex -translate-x-1/2 flex-col items-center outline-none hover:z-10 focus-visible:z-10" style={{height:stem(mark.tier)}}>
            <span className={`${dotSize(mark.tier)} shrink-0 rounded-full bg-verified shadow-[0_0_0_2px_rgba(8,14,14,.92),0_0_6px_rgba(61,219,196,.25)] transition-transform group-hover:scale-150 group-focus-visible:scale-150 group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-white`}/>
            <span aria-hidden className="w-px flex-1 bg-gradient-to-b from-verified/55 to-verified/0"/>
            {/* Hover card: kept inside the plot by opening away from the nearer edge. */}
            <span aria-hidden className={`pointer-events-none absolute bottom-full mb-3 hidden w-56 rounded-lg bg-[#0c1514]/95 p-3 text-left shadow-[0_8px_24px_rgba(0,0,0,.45),inset_0_0_0_1px_rgba(255,255,255,.12)] group-hover:block group-focus-visible:block ${mark.x>.7?"right-0":mark.x<.3?"left-0":"left-1/2 -translate-x-1/2"}`}>
              <span className="mono block text-[10.5px] text-verified">{mark.id} · {readableDate(mark.date)}</span>
              <span className="mt-1 line-clamp-3 block text-[12.5px] leading-[1.35] text-white">{mark.title}</span>
            </span>
          </Link>
        </div>)}</div>
        {view.count===0&&<p className="absolute inset-0 flex items-center justify-center text-[13px] text-inverse-muted">No verified incidents in this window.</p>}
      </div>
      {/* Year ticks: a short mark under the axis and its label. */}
      <div aria-hidden className="mono relative mx-2 mt-0 h-6 text-[10px] text-inverse-muted">{view.ticks.map((tick)=><span key={tick.x} className={`absolute top-0 flex -translate-x-1/2 flex-col items-center ${tick.phoneHidden?"max-sm:hidden":""}`} style={{left:`${tick.x*100}%`}}><span className="h-1.5 w-px bg-white/30"/>{withLabel.has(tick.x)&&<span className="mt-1">{tick.label}</span>}</span>)}</div>
    </div>
  </div>;
}
