import {buildMentionRing} from "@/lib/frontier/mention-ring";

const SIZE=320;

/** Segmented ring of each share of this week's mentions (by group, or by name), in the style of the Threat Index
 * meter. The center names the largest share. Text stays in text inks; the segments carry the hues (hue classes).
 * large: the phone header, where the ring is the page's headline graphic and its center text can grow. */
export function MentionRing({totals,caption="of all mentions",className="",large=false}:{totals:{key:string;title:string;total:number;hue:string}[];caption?:string;className?:string;large?:boolean}){
  const sum=totals.reduce((total,item)=>total+item.total,0);
  const ring=buildMentionRing(totals.map(({key,total})=>({key,total})),{size:SIZE});
  const lead=totals.reduce((best,item)=>item.total>best.total?item:best,totals[0]);
  const pct=(n:number)=>sum?Math.round((n/sum)*100):0;
  const hues=new Map(totals.map((item)=>[item.key,item.hue]));
  return <figure role="img" aria-label={`Share of mentions by group: ${totals.map((item)=>`${item.title} ${pct(item.total)}%`).join(", ")}.`} className={`@container relative ${className}`}>
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="w-full overflow-visible" aria-hidden>
      {ring.map((segment)=><path key={segment.index} d={segment.path} className={`${hues.get(segment.key)??""} meter-segment`} style={{fill:"var(--hue)",animationDelay:`${segment.index*22}ms`}}/>)}
    </svg>
    {lead&&sum>0&&<div className="absolute inset-0 flex flex-col items-center justify-center px-[19%] text-center">
      <p className="number text-[26cqi] leading-[.85]">{pct(lead.total)}<span className={`ml-0.5 align-top font-medium text-inverse-muted ${large?"text-[6cqi]":"text-base"}`}>%</span></p>
      <p className={`mt-[5cqi] font-medium leading-tight text-white ${large?"text-[clamp(13px,6.2cqi,20px)]":"text-[clamp(11px,7.5cqi,15px)]"}`}>{lead.title}</p>
      <p className={`mt-1 text-inverse-muted ${large?"text-[clamp(10px,4.2cqi,13px)]":"text-[clamp(9px,5.5cqi,11px)]"}`}>{caption}</p>
    </div>}
  </figure>;
}
