import {PROJECT_STAGES} from "@/lib/research/ai-capital-data";
import type {ProjectStage} from "@/lib/types/ai-capital";

export function MilestoneProgress({stage,inverse=false}:{stage:ProjectStage;inverse?:boolean}){
  const current=PROJECT_STAGES.findIndex((item)=>item.id===stage);
  return <div aria-label={`Current milestone: ${PROJECT_STAGES[current]?.label??stage}`}>
    <div className="grid grid-cols-5 gap-1.5" aria-hidden="true">{PROJECT_STAGES.map((item,index)=><span key={item.id} className={`h-1 rounded-full ${index<=current?"accent-bar":(inverse?"bg-white/15":"bg-line")}`}/>)}</div>
    <div className={`mt-2 flex items-center justify-between gap-3 text-[11px] font-medium uppercase tracking-[.09em] ${inverse?"text-inverse-muted":"text-muted"}`}>
      <span>Current milestone</span><span className={inverse?"text-inverse-text":"text-ink"}>{PROJECT_STAGES[current]?.label??stage}</span>
    </div>
  </div>;
}
