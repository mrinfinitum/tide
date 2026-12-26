import Link from "next/link";
import {TIER_HEIGHT,type TimelineMark} from "@/lib/frontier/records-insights";
import {readableDate,taxonomyLabel} from "@/lib/frontier/presentation";

const TIERS=["T1-incident","T2-cascade","T3-systemic-shock"] as const;

/**
 * Every record on one line: verified incidents placed by date across 2025–2026, then a break, then the 2045 scenarios.
 * Stem height is the severity tier, so the tall ones read first. Each head links to its record.
 */
export function RecordTimeline({marks,scenarios,version,fromYear,toYear}:{marks:TimelineMark[];scenarios:{id:string;title:string;tier:string}[];version:string;fromYear:number;toYear:number}){
  const years=Array.from({length:toYear-fromYear+1},(_,i)=>fromYear+i);
  const stem=(tier:string)=>`${Math.round((TIER_HEIGHT[tier]??.3)*100)}%`;
  const head=(id:string,title:string,tier:string,when:string,scenario:boolean)=><Link href={`/records/${id}`} title={`${id} · ${title}`} aria-label={`${id}, ${when}, ${taxonomyLabel(version,tier)}: ${title}`}
    className="group absolute bottom-0 flex -translate-x-1/2 flex-col items-center outline-none" style={{height:stem(tier)}}>
    <span className={`size-2.5 shrink-0 rounded-full ring-2 ring-black/40 sm:size-3.5 sm:ring-4 transition-transform group-hover:scale-125 group-focus-visible:scale-125 group-focus-visible:outline-2 group-focus-visible:outline-white ${scenario?"bg-scenario":"bg-verified"}`}/>
    <span aria-hidden className={`w-[2px] flex-1 ${scenario?"bg-scenario/45":"bg-verified/45"}`}/>
  </Link>;
  return <figure className="rounded-2xl bg-black/25 p-5 ring-1 ring-white/10 md:p-6">
    <figcaption className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1"><span className="eyebrow !text-inverse-muted">Every record on one line</span><span className="mono text-[11px] text-inverse-muted">taller = more severe</span></figcaption>
    <div className="mt-5 flex gap-2">
      <div className="relative h-44 flex-1 border-b border-white/25">
        {TIERS.map((tier)=><div key={tier} aria-hidden className="absolute inset-x-0 border-t border-dashed border-white/10" style={{bottom:stem(tier)}}><span className="mono absolute -top-2 right-0 bg-transparent text-[9px] text-inverse-muted">{tier.slice(0,2)}</span></div>)}
        {years.slice(1).map((year,i)=><div key={year} aria-hidden className="absolute inset-y-0 border-l border-white/10" style={{left:`${((i+1)/years.length)*100}%`}}/>)}
        <div className="absolute inset-y-0 left-2 right-6">{marks.map((mark)=><div key={mark.id} className="absolute inset-y-0" style={{left:`${mark.x*100}%`}}>{head(mark.id,mark.title,mark.tier,readableDate(mark.date),false)}</div>)}</div>
      </div>
      <div aria-hidden className="flex w-5 flex-col items-center justify-end pb-1 text-inverse-muted"><span className="mono text-[12px] leading-none tracking-[-.1em]">{"//"}</span></div>
      <div className="relative h-44 w-[34%] sm:w-[26%] border-b border-dashed border-[color-mix(in_srgb,var(--scenario)_60%,transparent)]">
        {TIERS.map((tier)=><div key={tier} aria-hidden className="absolute inset-x-0 border-t border-dashed border-white/10" style={{bottom:stem(tier)}}/>)}
        <div className="absolute inset-y-0 left-3 right-3">{scenarios.map((item,i)=><div key={item.id} className="absolute inset-y-0" style={{left:`${scenarios.length>1?(i/(scenarios.length-1))*100:50}%`}}>{head(item.id,item.title,item.tier,"2045 scenario",true)}</div>)}</div>
      </div>
    </div>
    <div aria-hidden className="mono mt-2 flex gap-2 text-[10px] text-inverse-muted">
      <div className="relative h-3 flex-1">{years.map((year,i)=><span key={year} className="absolute" style={{left:`${(i/years.length)*100}%`}}>{year}</span>)}</div>
      <div className="w-5"/>
      <div className="w-[34%] sm:w-[26%] text-center text-scenario">2045</div>
    </div>
    <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 border-t border-white/10 pt-4 text-[12px] text-inverse-muted">
      <span className="inline-flex items-center gap-1.5"><span aria-hidden className="size-2.5 rounded-full bg-verified"/>Verified incident</span>
      <span className="inline-flex items-center gap-1.5"><span aria-hidden className="size-2.5 rounded-full bg-scenario"/>Modelled 2045 scenario</span>
      <span>T1 incident · T2 cascade · T3 systemic shock</span>
    </p>
  </figure>;
}
