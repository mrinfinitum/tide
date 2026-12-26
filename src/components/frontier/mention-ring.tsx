import {groupHue,type EntityGroup} from "@/lib/frontier/entities";
import {buildMentionRing} from "@/lib/frontier/mention-ring";

const SIZE=320;

/** Segmented ring of each group's share of this week's mentions, in the style of the Threat Index meter.
 * The centre names the group with the largest share. Text stays in text inks; the segments carry the hues. */
export function MentionRing({totals,className=""}:{totals:{key:EntityGroup;title:string;total:number}[];className?:string}){
  const sum=totals.reduce((total,item)=>total+item.total,0);
  const ring=buildMentionRing(totals.map(({key,total})=>({key,total})),{size:SIZE});
  const lead=totals.reduce((best,item)=>item.total>best.total?item:best,totals[0]);
  const pct=(n:number)=>sum?Math.round((n/sum)*100):0;
  return <figure role="img" aria-label={`Share of mentions by group: ${totals.map((item)=>`${item.title} ${pct(item.total)}%`).join(", ")}.`} className={`@container relative ${className}`}>
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="w-full overflow-visible" aria-hidden>
      {ring.map((segment)=><path key={segment.index} d={segment.path} className={`${groupHue(segment.key)} meter-segment`} style={{fill:"var(--hue)",animationDelay:`${segment.index*22}ms`}}/>)}
    </svg>
    {lead&&sum>0&&<div className="absolute inset-0 flex flex-col items-center justify-center px-[19%] text-center">
      <p className="number text-[26cqi] leading-[.85]">{pct(lead.total)}<span className="ml-0.5 align-top text-base font-medium text-inverse-muted">%</span></p>
      <p className="mt-[5cqi] text-[clamp(11px,7.5cqi,15px)] font-medium leading-tight text-white">{lead.title}</p>
      <p className="mt-1 text-[clamp(9px,5.5cqi,11px)] text-inverse-muted">of all mentions</p>
    </div>}
  </figure>;
}
