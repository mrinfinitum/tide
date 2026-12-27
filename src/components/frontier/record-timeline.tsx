import Link from "next/link";
import {PHONE_TIMELINE_VIEW,TIER_HEIGHT,type TimelineView} from "@/lib/frontier/records-insights";
import {readableDate,taxonomyLabel} from "@/lib/frontier/presentation";
import {TimelineZoom} from "./timeline-zoom";

const TIERS=["T1-incident","T2-cascade","T3-systemic-shock"] as const;
const stem=(tier:string)=>`${Math.round((TIER_HEIGHT[tier]??.3)*100)}%`;

/**
 * Every verified incident on one line, placed by the date it happened. Stem height is the severity tier, so the
 * most serious read first. Each head links to its record. Real incidents only: no scenarios or projections.
 * Zoom buttons switch between the last 6, 12 and 24 months and the whole range; phones start on two years, where
 * the dots have room, and wider screens on the whole range.
 */
export function RecordTimeline({views,version}:{views:TimelineView[];version:string}){
  const all=views.find((view)=>view.key==="all");
  return <figure className="hero-inset md:p-6">
    <figcaption className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1"><span className="eyebrow !text-inverse-muted">Every incident on one line</span><span className="mono text-[11px] text-inverse-muted">taller = more severe</span></figcaption>
    <TimelineZoom phoneDefault={PHONE_TIMELINE_VIEW} wideDefault="all" panels={views.map((view)=>({key:view.key,label:view.label,count:view.count,node:<Plot view={view} version={version}/>}))}/>
    <p className="mt-4 border-t border-white/10 pt-4 text-[12px] text-inverse-muted">Severity: T1 incident · T2 cascade · T3 systemic shock. The windows end today.{all?.split&&(all.narrower??1)>1?` In All, years before ${all.split.year}, left of the dashed line, are drawn about ${all.narrower} times narrower.`:""} Tap or tab to a dot for its record.</p>
  </figure>;
}

function Plot({view,version}:{view:TimelineView;version:string}){
  return <>
    <div className="relative mt-5 h-44 border-b border-white/25">
      {TIERS.map((tier)=><div key={tier} aria-hidden className="absolute inset-x-0 border-t border-dashed border-white/10" style={{bottom:stem(tier)}}><span className="mono absolute -top-2 right-0 text-[9px] text-inverse-muted">{tier.slice(0,2)}</span></div>)}
      <div aria-hidden className="absolute inset-y-0 left-2 right-7">{view.ticks.filter((tick)=>tick.x>0).map((tick)=><div key={tick.x} className={`absolute inset-y-0 border-l ${tick.dashed?"border-dashed border-white/35":"border-white/10"}`} style={{left:`${tick.x*100}%`}}/>)}</div>
      <div className="absolute inset-y-0 left-2 right-7">{view.marks.map((mark)=><div key={mark.id} className="absolute inset-y-0" style={{left:`${mark.x*100}%`}}>
        <Link href={`/records/${mark.id}`} title={`${mark.id} · ${mark.title}`} aria-label={`${mark.id}, ${readableDate(mark.date)}, ${taxonomyLabel(version,mark.tier)}: ${mark.title}`}
          className="group absolute bottom-0 flex -translate-x-1/2 flex-col items-center outline-none" style={{height:stem(mark.tier)}}>
          <span className="size-3.5 shrink-0 rounded-full bg-verified ring-2 ring-black/40 transition-transform group-hover:scale-125 group-focus-visible:scale-125 group-focus-visible:outline-2 group-focus-visible:outline-white sm:ring-4"/>
          <span aria-hidden className="w-[2px] flex-1 bg-verified/45"/>
        </Link>
      </div>)}</div>
      {view.count===0&&<p className="absolute inset-0 flex items-center justify-center text-[13px] text-inverse-muted">No verified incidents in this window.</p>}
    </div>
    <div aria-hidden className="mono relative mt-2 mr-7 ml-2 h-3 text-[10px] text-inverse-muted">{view.ticks.map((tick)=><span key={tick.x} className={`absolute -translate-x-1/2 first:translate-x-0 ${tick.phoneHidden?"max-sm:hidden":""}`} style={{left:`${tick.x*100}%`}}>{tick.label}</span>)}</div>
  </>;
}
