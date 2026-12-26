import type {Metadata} from "next";
import { AppShell } from "@/components/layout/app-shell";
import { PageHero } from "@/components/layout/page-hero";
import { MetricGrid } from "@/components/indicators/metric-grid";
import { SectionHeading } from "@/components/ui/section-heading";
import { loadEconomyGroups } from "@/lib/data/dashboard/live-overlays";
import {BeginnerBrief} from "@/components/guidance/beginner-brief";
import {buildEconomyBrief} from "@/lib/guidance/beginner";

export const metadata:Metadata={title:"Economy",description:"Jobs, prices and output from official sources, to see whether AI is reaching the real economy.",alternates:{canonical:"/economy"}};

export const dynamic = "force-dynamic";

export default async function EconomyPage() {
  const economyGroups = await loadEconomyGroups();
  const brief=buildEconomyBrief(economyGroups);
  const groups=Object.entries(economyGroups);
  const metrics=groups.flatMap(([,list])=>list);
  const stale=metrics.filter((metric)=>metric.freshness==="stale").length;
  const sourced=metrics.filter((metric)=>metric.source).length;
  // The header describes the page; the current reading is the brief's, computed from the indicators below.
  return <AppShell active="economy"><PageHero tone="blue" eyebrow="Live signals · Macro conditions" title="Economy"
      lede={<p>Jobs, prices and output from official sources, to see whether AI is reaching the real economy. Rate of change matters more than any single level.</p>}
      stats={[{value:metrics.length,label:"Indicators"},{value:sourced,label:"From FRED"},{value:stale,label:"Stale"}]}
      note={stale>0?<span className="!text-[#ff8a9a]">{stale} {stale===1?"indicator is":"indicators are"} stale and marked below.</span>:undefined}/>
    <BeginnerBrief brief={brief}/>{groups.map(([group, list], index) => <section key={group} id={index===0?"full-dashboard":undefined} className="page-section"><SectionHeading index={`0${index + 1}`} eyebrow="Economic pillar" title={group}/><MetricGrid metrics={list}/></section>)}
  </AppShell>;
}
