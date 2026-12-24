import type {Metadata} from "next";
import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/layout/page-header";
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
  return <AppShell active="economy"><PageHeader eyebrow="Macro conditions" title="Economy" description="Inflation is cooling, growth remains positive, and labor is gradually losing momentum. Rate of change matters more than any single level." status="Economic state · Slow expansion"/>
    <BeginnerBrief brief={brief}/>{Object.entries(economyGroups).map(([group, metrics], index) => <section key={group} id={index===0?"full-dashboard":undefined} className="px-6 py-14 md:px-10 md:py-20"><SectionHeading index={`0${index + 1}`} eyebrow="Economic pillar" title={group}/><MetricGrid metrics={metrics}/></section>)}
  </AppShell>;
}
