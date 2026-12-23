import type {AiCapitalProject} from "@/lib/types/ai-capital";

const areas=["Compute","Data centers","Networking","Energy","Grid","Construction","Workforce"] as const;

export function SpendingMap({projects}:{projects:readonly AiCapitalProject[]}){
  return <div>
    <p className="mb-5 max-w-3xl text-sm leading-6 text-muted">Marks show where official project descriptions say money or infrastructure is directed. They do not estimate how many dollars go to each category.</p>

    {/* Phones: one card per program listing the areas it names. */}
    <ul className="grid gap-2 md:hidden">
      {projects.map((project)=>{
        const included=areas.filter((area)=>project.spendAreas.includes(area));
        const missing=areas.filter((area)=>!project.spendAreas.includes(area));
        return <li key={project.id} className="card p-5">
          <strong className="block font-medium">{project.name}</strong>
          <small className="text-muted">{project.players[0]}</small>
          <p className="eyebrow mt-4">Directed to</p>
          <ul className="mt-2 flex flex-wrap gap-1.5">{included.map((area)=><li key={area} className="pill !py-1 !text-[12px]"><span aria-hidden className="accent-text">●</span>{area}</li>)}</ul>
          {missing.length>0&&<p className="mt-3 text-xs leading-5 text-muted">Not disclosed: {missing.join(", ")}</p>}
        </li>;
      })}
    </ul>

    {/* Tablet and up: the full program-by-area matrix. */}
    <div className="card relative hidden overflow-x-auto md:block"><table className="w-full min-w-[640px] border-collapse text-left">
      <caption className="sr-only">Spending areas named by each AI capital program</caption>
      <thead><tr className="text-muted"><th scope="col" className="eyebrow w-[22%] px-5 py-4 font-medium">Program</th>{areas.map((area)=><th key={area} scope="col" className="px-1 py-4 text-center text-[10px] font-medium uppercase tracking-[.08em]">{area}</th>)}</tr></thead>
      <tbody>{projects.map((project)=><tr key={project.id} className="border-t hairline">
        <th scope="row" className="px-5 py-4 font-normal"><strong className="block font-medium">{project.name}</strong><small className="text-muted">{project.players[0]}</small></th>
        {areas.map((area)=>{const on=project.spendAreas.includes(area);return <td key={area} className={`px-1 py-4 text-center text-lg ${on?"accent-text":"text-line"}`}><span aria-hidden>{on?"●":"·"}</span><span className="sr-only">{on?"Included":"Not disclosed"}</span></td>;})}
      </tr>)}</tbody>
    </table></div>
  </div>;
}
