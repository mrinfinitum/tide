import Link from "next/link";
import {TIER_HEIGHT,timelineX,type TimelineMark,type TimelineSplit} from "@/lib/frontier/records-insights";
import {readableDate,taxonomyLabel} from "@/lib/frontier/presentation";

const TIERS=["T1-incident","T2-cascade","T3-systemic-shock"] as const;

/**
 * Every verified incident on one line, placed by the date it happened. Stem height is the severity tier, so the
 * most serious read first. Each head links to its record. Real incidents only: no scenarios or projections.
 */
export function RecordTimeline({marks,version,fromYear,toYear,split}:{marks:TimelineMark[];version:string;fromYear:number;toYear:number;split?:TimelineSplit}){
  const years=Array.from({length:toYear-fromYear+1},(_,i)=>fromYear+i);
  const at=(year:number)=>`${timelineX(year,fromYear,toYear,split)*100}%`;
  // Before a split the years are narrow: every other one is labelled, and on phones every fourth.
  const early=(year:number)=>Boolean(split)&&year<split!.year;
  const labelled=years.filter((year)=>!early(year)||(year-fromYear)%2===0);
  const narrower=split?Math.round(((1-split.share)/(toYear+1-split.year))/(split.share/(split.year-fromYear))):1;
  const stem=(tier:string)=>`${Math.round((TIER_HEIGHT[tier]??.3)*100)}%`;
  return <figure className="hero-inset md:p-6">
    <figcaption className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1"><span className="eyebrow !text-inverse-muted">Every incident on one line</span><span className="mono text-[11px] text-inverse-muted">taller = more severe</span></figcaption>
    <div className="relative mt-5 h-44 border-b border-white/25">
      {TIERS.map((tier)=><div key={tier} aria-hidden className="absolute inset-x-0 border-t border-dashed border-white/10" style={{bottom:stem(tier)}}><span className="mono absolute -top-2 right-0 text-[9px] text-inverse-muted">{tier.slice(0,2)}</span></div>)}
      <div aria-hidden className="absolute inset-y-0 left-2 right-7">{years.slice(1).map((year)=><div key={year} className={`absolute inset-y-0 border-l ${split?.year===year?"border-dashed border-white/35":"border-white/10"}`} style={{left:at(year)}}/>)}</div>
      <div className="absolute inset-y-0 left-2 right-7">{marks.map((mark)=><div key={mark.id} className="absolute inset-y-0" style={{left:`${mark.x*100}%`}}>
        <Link href={`/records/${mark.id}`} title={`${mark.id} · ${mark.title}`} aria-label={`${mark.id}, ${readableDate(mark.date)}, ${taxonomyLabel(version,mark.tier)}: ${mark.title}`}
          className="group absolute bottom-0 flex -translate-x-1/2 flex-col items-center outline-none" style={{height:stem(mark.tier)}}>
          <span className="size-3 shrink-0 rounded-full bg-verified ring-2 ring-black/40 transition-transform group-hover:scale-125 group-focus-visible:scale-125 group-focus-visible:outline-2 group-focus-visible:outline-white sm:size-3.5 sm:ring-4"/>
          <span aria-hidden className="w-[2px] flex-1 bg-verified/45"/>
        </Link>
      </div>)}</div>
    </div>
    <div aria-hidden className="mono relative mt-2 mr-7 ml-2 h-3 text-[10px] text-inverse-muted">{labelled.map((year)=><span key={year} className={`absolute ${early(year)&&(year-fromYear)%4!==0?"max-sm:hidden":""}`} style={{left:at(year)}}>{year}</span>)}</div>
    <p className="mt-4 border-t border-white/10 pt-4 text-[12px] text-inverse-muted">Severity: T1 incident · T2 cascade · T3 systemic shock.{split&&narrower>1?` Years before ${split.year}, left of the dashed line, are drawn about ${narrower} times narrower.`:""} Hover or tab to a dot for its record.</p>
  </figure>;
}
