import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/layout/page-header";
import { MetricGrid } from "@/components/indicators/metric-grid";
import { SectionHeading } from "@/components/ui/section-heading";
import { loadEconomyGroups } from "@/lib/data/dashboard/live-overlays";
import {BeginnerBrief} from "@/components/guidance/beginner-brief";
import {buildEconomyBrief} from "@/lib/guidance/beginner";

export const dynamic = "force-dynamic";

export default async function EconomyPage() {
  const economyGroups = await loadEconomyGroups();
  const brief=buildEconomyBrief(economyGroups);
  return <AppShell active="economy"><PageHeader eyebrow="Macro conditions" title="Economy" description="Inflation is cooling, growth remains positive, and labor is gradually losing momentum. Rate of change matters more than any single level." status="Economic state · Slow expansion"/>
    <BeginnerBrief brief={brief}/>{Object.entries(economyGroups).map(([group, metrics], index) => <section key={group} id={index===0?"full-dashboard":undefined} className="px-5 py-12 md:px-10 md:py-14"><SectionHeading index={`0${index + 1}`} eyebrow="Economic pillar" title={group}/><MetricGrid metrics={metrics}/></section>)}
  </AppShell>;
}
