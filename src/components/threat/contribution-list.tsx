import type {StoryContribution} from "@/lib/threat/engine";
import {CATEGORY_DEFINITIONS,SEVERITY_LABELS,STAGE_LABELS} from "@/lib/threat/taxonomy";
import {severityClass} from "./format";

export function ContributionList({contributions,limit=12}:{contributions:readonly StoryContribution[];limit?:number}){
  if(contributions.length===0)return <div className="border-y hairline bg-surface px-5 py-10"><p className="font-medium">No threat-relevant stories have been classified in this window.</p><p className="mt-2 text-sm text-muted">Run the news ingestion and classification jobs. TIDE will not fill the list with invented stories.</p></div>;
  return <ol className="border-t hairline">{contributions.slice(0,limit).map((item,index)=><li key={`${item.newsItemId}:${item.category}`} className="grid gap-3 border-b hairline py-5 md:grid-cols-[3rem_1fr_9rem]">
    <p className="number text-2xl text-line">{String(index+1).padStart(2,"0")}</p>
    <div>
      <p className="eyebrow">{CATEGORY_DEFINITIONS[item.category].label} · <span className={severityClass(item.severity)}>{SEVERITY_LABELS[item.severity]}</span> · {STAGE_LABELS[item.stage]} · {item.sourceName}</p>
      <h3 className="mt-2 text-lg font-medium leading-snug tracking-[-.02em]"><a href={item.url} target="_blank" rel="noreferrer" className="hover:text-sea">{item.title} ↗</a></h3>
      {item.rationale&&<p className="mt-2 text-sm leading-6 text-muted">{item.rationale}</p>}
    </div>
    <div className="md:text-right"><p className="number text-3xl">+{item.contribution.toFixed(2)}</p><p className="mt-1 font-mono text-[11px] leading-5 text-muted">{item.severityWeight} sev × {item.stageWeight} stage × {item.sourceWeight} source × {item.decay.toFixed(2)} decay</p></div>
  </li>)}</ol>;
}
