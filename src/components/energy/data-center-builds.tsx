import {MilestoneProgress} from "@/components/ai/milestone-progress";
import type {AiCapitalProject} from "@/lib/types/ai-capital";

// The largest disclosed AI data center programs, one colored card each: where, how big, what it costs, how far along,
// and the source with the date it was published and last checked. Data is from lib/research/ai-capital-data.ts.
const HUES=["hue-1","hue-3","hue-2","hue-4","hue-5","hue-6"] as const;
const date=(value:string)=>new Date(`${value.slice(0,10)}T12:00:00Z`).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"});

export function DataCenterBuilds({projects}:{projects:readonly AiCapitalProject[]}){
  return <ul className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">{projects.map((project,index)=><li key={project.id} className={`card ${HUES[index%HUES.length]} hue-glow hue-edge flex flex-col p-6`}>
    <p className="eyebrow hue-text">{project.location}</p>
    <h3 className="mt-2 text-[20px] leading-snug font-semibold tracking-[-.015em]">{project.name}</h3>
    <p className="mt-1 text-[13px] text-muted">{project.players.join(" · ")}</p>
    <dl className="mt-5 grid grid-cols-2 gap-3">
      <div className="subcard p-3"><dt className="eyebrow">Spending</dt><dd className="number hue-text mt-1 text-[1.6rem] leading-none">{project.spendAmount}</dd><dd className="mt-1 text-[12px] leading-4 text-muted">{project.spendContext}</dd></div>
      <div className="subcard p-3"><dt className="eyebrow">Size</dt><dd className="mt-1 text-[14px] leading-5">{project.capacityLabel}</dd></div>
    </dl>
    <div className="mt-5"><MilestoneProgress stage={project.stage}/></div>
    <p className="mt-4 line-clamp-3 text-sm leading-6 text-muted">{project.milestone}</p>
    <p className="t-source mt-auto pt-4"><a href={project.source.url} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">{project.source.name}</a> · published {date(project.source.publishedAt)} · checked {date(project.source.checkedAt)}</p>
  </li>)}</ul>;
}
