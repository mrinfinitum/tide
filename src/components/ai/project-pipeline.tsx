import {MilestoneProgress} from "./milestone-progress";
import {CompanyMark,companySlug} from "@/components/brand/company-mark";
import type {AiCapitalProject} from "@/lib/types/ai-capital";

const date=(value:string)=>new Intl.DateTimeFormat("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"}).format(new Date(`${value}T00:00:00Z`));

export function ProjectPipeline({projects}:{projects:readonly AiCapitalProject[]}){
  return <div className="grid gap-2">{projects.map((project,index)=><article key={project.id} className="card grid gap-7 p-6 md:grid-cols-[.8fr_1.35fr] md:gap-12 md:p-8">
    <div><p className="eyebrow">{String(index+1).padStart(2,"0")} · {project.location}</p><p className="number mt-5 text-[clamp(2.4rem,4vw,4rem)] leading-none text-ink">{project.spendAmount}</p><p className="mt-3 max-w-sm text-sm font-medium leading-6 text-muted">{project.spendContext}</p><p className="mt-4 text-base font-medium text-sea">{project.capacityLabel}</p></div>
    <div><h3 className="display text-3xl md:text-4xl">{project.name}</h3><ul className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2.5" aria-label="Companies involved">{project.players.map((player)=><li key={player} className="flex items-center gap-2 text-sm font-medium text-muted">{companySlug(player)&&<CompanyMark name={player} size="md"/>}{player}</li>)}</ul><p className="mt-5 max-w-3xl text-base leading-7 text-muted">{project.summary}</p><div className="mt-6"><MilestoneProgress stage={project.stage}/></div><p className="mt-4 border-l-2 border-[var(--accent-from)] pl-4 text-sm leading-6">{project.milestone}</p><div className="mt-5 flex flex-wrap gap-2">{project.spendAreas.map((area)=><span key={area} className="tag tag-muted">{area}</span>)}</div>{[project.source,...(project.also??[])].map((source,i)=><p key={source.url} className={`meta ${i?"mt-1":"mt-5"}`}><a className="text-link hover:text-ink" href={source.url} target="_blank" rel="noreferrer">{source.name} source</a> · Published {date(source.publishedAt)} · Checked {date(source.checkedAt)}</p>)}</div>
  </article>)}</div>;
}
