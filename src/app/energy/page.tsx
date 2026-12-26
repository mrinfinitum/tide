import type {Metadata} from "next";
import {EconomyTabs} from "@/components/economy/economy-tabs";
import {MilestoneProgress} from "@/components/ai/milestone-progress";
import {EnergyImpact} from "@/components/energy/energy-impact";
import {EnergyPipeline} from "@/components/energy/energy-pipeline";
import {AppShell} from "@/components/layout/app-shell";
import {PageHero} from "@/components/layout/page-hero";
import {SectionHeading} from "@/components/ui/section-heading";
import {MetricGrid} from "@/components/indicators/metric-grid";
import {loadPowerMetrics} from "@/lib/data/dashboard/live-overlays";
import {aiCapitalProjects,energyInfrastructureProjects} from "@/lib/research/ai-capital-data";
import {interpretAiCapital} from "@/lib/research/ai-capital-insights";
import {BeginnerBrief} from "@/components/guidance/beginner-brief";
import {buildEnergyBrief} from "@/lib/guidance/beginner";
import {pageMetadata} from "@/lib/frontier/seo";
import {JsonLd} from "@/components/frontier/json-ld";
import {sectionGraph} from "@/lib/frontier/structured-data";

export const metadata:Metadata=pageMetadata({title:"Energy",description:"Power demand and prices behind the AI buildout, from official public series.",path:"/energy"});

export const dynamic="force-dynamic";

export default async function EnergyPage(){
  const power=await loadPowerMetrics();
  const insight=interpretAiCapital(aiCapitalProjects,energyInfrastructureProjects);
  const brief=buildEnergyBrief(insight);
  return <AppShell active="economy">
    <JsonLd data={sectionGraph("/energy","WebPage")}/>
    <EconomyTabs active="energy"/>
    <PageHero tone="blue" eyebrow="Live signals · Power and infrastructure" title="Energy"
      lede={<p>Track the power generation, grid capacity, commercial agreements, and construction milestones supporting the AI buildout.</p>}
      stats={[{value:insight.trackedEnergyProjects,label:"Sourced programs"},{value:insight.energyCommitted,label:"Committed"},{value:insight.energyUnderway,label:"In construction"}]}
      visual={<div className="hero-inset">
        <p className="eyebrow kicker !text-inverse-muted [--kicker:var(--accent-from)]">Energy tide</p>
        <p className="mt-3 text-[15px] leading-7 text-inverse-muted">AI demand is pulling electricity, generation, grid connections, transformers, and long-duration power contracts into the center of the capital cycle.</p>
        <div className="mt-6"><MilestoneProgress stage="agreements" inverse/></div>
        <p className="meta mt-3 !text-inverse-muted">The stage key describes disclosed milestones, not a fabricated completion percentage.</p>
      </div>}/>
    <BeginnerBrief brief={brief}/>
    <section className="page-section" id="full-dashboard"><SectionHeading index="01" eyebrow="Capacity buildout" title="Power projects supporting AI"/><EnergyPipeline projects={energyInfrastructureProjects}/><p className="meta mt-4 px-1">Commercial terms are shown only when publicly disclosed. Capacity figures can describe portfolios or potential programs and should not be summed as operating generation.</p></section>
    <section className="page-section"><SectionHeading index="02" eyebrow="Official statistics" title="Power prices and output"/>
      {power.length?<MetricGrid metrics={power}/>:<p className="card p-6 text-sm text-muted">These series are not stored yet. They arrive with the daily FRED fetch.</p>}
      <p className="meta mt-4 px-1">Bureau of Labor Statistics, Energy Information Administration and Federal Reserve series, through FRED. Each card shows the series and the period of its newest observation.</p>
    </section>
    <section className="page-section"><SectionHeading index="03" eyebrow="What this means" title="Economy and crypto"/><EnergyImpact insight={insight}/></section>
  </AppShell>;
}
