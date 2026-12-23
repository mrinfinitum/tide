import {MilestoneProgress} from "./milestone-progress";
import type {AiCapitalProject} from "@/lib/types/ai-capital";

const date=(value:string)=>new Intl.DateTimeFormat("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"}).format(new Date(`${value}T00:00:00Z`));

export function ProjectPipeline({projects}:{projects:readonly AiCapitalProject[]}){
  return <div className="border-t hairline">{projects.map((project,index)=><article key={project.id} className="grid gap-7 border-b hairline py-8 md:grid-cols-[.8fr_1.35fr] md:gap-12">
    <div><p className="eyebrow">0{index+1} · {project.location}</p><p className="number mt-5 text-[clamp(2.4rem,4vw,4rem)] leading-none text-ink">{project.spendAmount}</p><p className="mt-3 max-w-sm text-sm font-medium leading-6 text-muted">{project.spendContext}</p><p className="mt-4 text-base font-medium text-sea">{project.capacityLabel}</p></div>
    <div><h3 className="text-2xl font-medium tracking-[-.04em] md:text-3xl">{project.name}</h3><p className="mt-2 text-sm font-medium text-muted">{project.players.join(" · ")}</p><p className="mt-5 max-w-3xl text-base leading-7 text-muted">{project.summary}</p><div className="mt-6"><MilestoneProgress stage={project.stage}/></div><p className="mt-4 border-l-2 border-sea pl-4 text-sm leading-6">{project.milestone}</p><div className="mt-5 flex flex-wrap gap-2">{project.spendAreas.map((area)=><span key={area} className="bg-surface px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-[.1em] text-muted">{area}</span>)}</div><p className="mt-5 text-xs leading-5 text-muted"><a className="underline decoration-line underline-offset-4 hover:text-ink" href={project.source.url} target="_blank" rel="noreferrer">{project.source.name} source ↗</a> · Published {date(project.source.publishedAt)} · Checked {date(project.source.checkedAt)}</p></div>
  </article>)}</div>;
}
