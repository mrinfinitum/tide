import type {AiCapitalProject} from "@/lib/types/ai-capital";

const areas=["Compute","Data centers","Networking","Energy","Grid","Construction","Workforce"] as const;

export function SpendingMap({projects}:{projects:readonly AiCapitalProject[]}){
  return <div>
    <p className="mb-5 max-w-3xl text-sm leading-6 text-muted">Marks show where official project descriptions say money or infrastructure is directed. They do not estimate how many dollars go to each category.</p>
    <div className="overflow-x-auto border-y hairline"><div className="min-w-[760px]">
      <div className="grid grid-cols-[1.55fr_repeat(7,.72fr)] bg-inverse px-4 py-3 text-inverse-muted"><span className="eyebrow !text-inverse-muted">Program</span>{areas.map((area)=><span key={area} className="text-center font-mono text-[10px] font-semibold uppercase tracking-[.08em]">{area}</span>)}</div>
      {projects.map((project)=><div key={project.id} className="grid grid-cols-[1.55fr_repeat(7,.72fr)] items-center border-t hairline px-4 py-4"><span><strong className="block font-medium">{project.name}</strong><small className="text-muted">{project.players[0]}</small></span>{areas.map((area)=><span key={area} className={`text-center text-lg ${project.spendAreas.includes(area)?"text-sea":"text-line"}`} aria-label={`${area}: ${project.spendAreas.includes(area)?"included":"not disclosed"}`}>{project.spendAreas.includes(area)?"●":"·"}</span>)}</div>)}
    </div></div>
  </div>;
}
