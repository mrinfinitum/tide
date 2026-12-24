import type {Metadata} from "next";
import {MilestoneProgress} from "@/components/ai/milestone-progress";
import {EnergyImpact} from "@/components/energy/energy-impact";
import {EnergyPipeline} from "@/components/energy/energy-pipeline";
import {AppShell} from "@/components/layout/app-shell";
import {PageHeader} from "@/components/layout/page-header";
import {SectionHeading} from "@/components/ui/section-heading";
import {aiCapitalProjects,energyInfrastructureProjects} from "@/lib/research/ai-capital-data";
import {interpretAiCapital} from "@/lib/research/ai-capital-insights";
import {BeginnerBrief} from "@/components/guidance/beginner-brief";
import {sentenceCase} from "@/lib/ui/text";
import {buildEnergyBrief} from "@/lib/guidance/beginner";

export const metadata:Metadata={title:"Energy",description:"Power demand and prices behind the AI buildout, from official public series.",alternates:{canonical:"/energy"}};

export default function EnergyPage(){
  const insight=interpretAiCapital(aiCapitalProjects,energyInfrastructureProjects);
  const brief=buildEnergyBrief(insight);
  return <AppShell active="energy">
    <PageHeader eyebrow="Power and infrastructure" title="Energy" description="Track the power generation, grid capacity, commercial agreements, and construction milestones supporting the AI buildout." status={`${insight.trackedEnergyProjects} sourced programs · ${insight.energyUnderway} in construction`}/>
    <BeginnerBrief brief={brief}/>
    <section className="glow-panel grid gap-10 px-6 py-10 md:grid-cols-[1fr_.8fr] md:px-10 md:py-14" id="full-dashboard">
      <div><p className="tag !bg-white !text-black">Energy tide</p><h2 className="mt-5 max-w-4xl text-[clamp(1.9rem,3.2vw,2.9rem)] display">{sentenceCase(insight.energyState)}</h2><p className="mt-6 max-w-3xl text-lg leading-8 text-inverse-muted">AI demand is pulling electricity, generation, grid connections, transformers, and long-duration power contracts into the center of the capital cycle.</p></div>
      <div className="flex flex-col justify-end"><div className="grid grid-cols-2 gap-2"><div className="rounded-2xl bg-white/[.06] p-4 ring-1 ring-white/10"><p className="number text-4xl md:text-5xl">{insight.energyCommitted}</p><p className="eyebrow mt-2 !text-inverse-muted">Programs committed</p></div><div className="rounded-2xl bg-white/[.06] p-4 ring-1 ring-white/10"><p className="number text-4xl md:text-5xl">{insight.energyUnderway}</p><p className="eyebrow mt-2 !text-inverse-muted">In construction</p></div></div><div className="mt-7"><MilestoneProgress stage="agreements" inverse/></div><p className="mt-3 text-xs leading-5 text-inverse-muted">The stage key describes disclosed milestones, not a fabricated completion percentage.</p></div>
    </section>
    <section className="px-6 py-14 md:px-10 md:py-20"><SectionHeading index="01" eyebrow="Capacity buildout" title="Power projects supporting AI"/><EnergyPipeline projects={energyInfrastructureProjects}/><p className="mt-5 text-xs leading-5 text-muted">Commercial terms are shown only when publicly disclosed. Capacity figures can describe portfolios or potential programs and should not be summed as operating generation.</p></section>
    <section className="px-6 py-14 md:px-10 md:py-20"><SectionHeading index="02" eyebrow="What this means" title="Economy and crypto"/><EnergyImpact insight={insight}/></section>
  </AppShell>;
}
