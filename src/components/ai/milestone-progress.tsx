import {PROJECT_STAGES} from "@/lib/research/ai-capital-data";
import type {ProjectStage} from "@/lib/types/ai-capital";

export function MilestoneProgress({stage,inverse=false}:{stage:ProjectStage;inverse?:boolean}){
  const current=PROJECT_STAGES.findIndex((item)=>item.id===stage);
  return <div aria-label={`Current milestone: ${PROJECT_STAGES[current]?.label??stage}`}>
    <div className="grid grid-cols-5 gap-1.5" aria-hidden="true">{PROJECT_STAGES.map((item,index)=><span key={item.id} className={`h-1.5 ${index<=current?(inverse?"bg-inverse-positive":"bg-sea"):(inverse?"bg-inverse-line":"bg-line")}`}/>)}</div>
    <div className={`mt-2 flex items-center justify-between gap-3 font-mono text-[11px] font-semibold uppercase tracking-[.12em] ${inverse?"text-inverse-muted":"text-muted"}`}>
      <span>Current milestone</span><span className={inverse?"text-inverse-text":"text-ink"}>{PROJECT_STAGES[current]?.label??stage}</span>
    </div>
  </div>;
}
