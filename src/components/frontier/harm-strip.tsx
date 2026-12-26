import {HARM_DIMENSIONS,HARM_WEIGHT} from "@/lib/frontier/records-insights";
import type {FrontierRecord} from "@/lib/schema";
import {SEVERITY_TIERS} from "@/lib/schema";

/** Rust fill strength per harm weight (none → severe). Shared with the harm grid on /records. */
export const HARM_FILL=["opacity-[.12]","opacity-40","opacity-70","opacity-100"];
const SHORT:Record<string,string>={physical:"Phys",economic:"Econ",legal_regulatory:"Legal",provenance_integrity:"Prov"};
export const HARM_WORD:Record<string,string>={none:"None",limited:"Limited",material:"Material",severe:"Severe",unknown:"Unknown"};

/** Four small squares, one per harm dimension, in the same rust scale as the harm grid. Unknown shows "?". */
export function HarmStrip({harms,labels=false}:{harms:FrontierRecord["harms"];labels?:boolean}){
  return <div className="flex shrink-0 items-end gap-1">
    {HARM_DIMENSIONS.map((d)=>{const level=harms[d.key];const weight=HARM_WEIGHT[level];return <span key={d.key} className="flex flex-col items-center gap-1">
      <span title={`${d.label} harm: ${HARM_WORD[level]}`} className="relative flex size-4 items-center justify-center overflow-hidden rounded-[4px] ring-1 ring-[var(--line)]">
        {weight!==null&&<span aria-hidden className={`absolute inset-0 bg-rust ${HARM_FILL[weight]}`}/>}
        {weight===null&&<span aria-hidden className="mono text-[9px] text-muted">?</span>}
      </span>
      {labels&&<span aria-hidden className="mono text-[9px] uppercase tracking-[.08em] text-muted">{SHORT[d.key]}</span>}
    </span>;})}
    <span className="sr-only">Harm: {HARM_DIMENSIONS.map((d)=>`${d.label} ${HARM_WORD[harms[d.key]].toLowerCase()}`).join(", ")}.</span>
  </div>;
}

/** Three rising bars for severity: T1 fills one, T2 two, T3 three (T0 none). The tier is also named in text beside it. */
export function TierPips({tier}:{tier:FrontierRecord["taxonomy"]["severity_tier"]}){
  const filled=SEVERITY_TIERS.indexOf(tier);
  return <span aria-hidden className="inline-flex items-end gap-[2px]">{[1,2,3].map((n)=><span key={n} className={`w-[3px] rounded-full ${n<=filled?"bg-rust":"bg-[var(--line)]"}`} style={{height:`${4+n*3}px`}}/>)}</span>;
}
