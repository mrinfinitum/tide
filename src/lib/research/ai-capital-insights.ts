import type {AiCapitalInterpretation,AiCapitalProject,EnergyInfrastructureProject,ProjectStage} from "../types/ai-capital";

const stageValue:Record<ProjectStage,number>={announced:0,agreements:1,construction:2,"partial-online":3,operational:4};

export function interpretAiCapital(projects:readonly AiCapitalProject[],energyProjects:readonly EnergyInfrastructureProject[]):AiCapitalInterpretation{
  const underway=projects.filter((project)=>stageValue[project.stage]>=2).length;
  const energyCommitted=energyProjects.filter((project)=>stageValue[project.stage]>=1).length;
  const energyUnderway=energyProjects.filter((project)=>stageValue[project.stage]>=2).length;
  const operating=projects.filter((project)=>stageValue[project.stage]>=3).length;
  const state=underway>=3&&operating>=1?"BUILDOUT ACCELERATING":underway>=1?"BUILDOUT UNDERWAY":"PLANS FORMING";
  return{
    state,
    underway,
    trackedProjects:projects.length,
    energyState:energyUnderway>=1?"POWER BUILDOUT UNDERWAY":energyCommitted>=1?"POWER AGREEMENTS FORMING":"PLANS FORMING",
    energyCommitted,
    energyUnderway,
    trackedEnergyProjects:energyProjects.length,
    economy:`${underway} of ${projects.length} tracked AI infrastructure programs have reached construction or partial operation. That supports demand for equipment, electrical systems, skilled trades, networking, cooling, and local services. The economic benefit arrives before every facility is productive, while the eventual productivity payoff can take longer.`,
    energy:`${energyCommitted} tracked power programs have at least reached the agreement stage. AI is turning electricity availability, grid connections, turbines, nuclear fuel, transformers, and permitting into major capital constraints. Faster buildout can support industrial activity; shortages can raise regional power and construction costs.`,
    crypto:"AI infrastructure spending is not the same as crypto liquidity. It may support broader risk appetite and semiconductor demand, but it can also compete with Bitcoin miners for power, grid access, equipment, and financing. The crypto impact depends on liquidity, real yields, the dollar, and mining economics—not AI headlines alone.",
    watch:["Transformer and grid-connection lead times","Construction milestones versus announcements","Power prices in data-center regions","Whether revenue growth catches up with capital spending","Credit conditions funding long-duration projects"],
  };
}
