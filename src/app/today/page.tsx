import { AppShell } from "@/components/layout/app-shell";
import { EconomicRegime } from "@/components/dashboard/economic-regime";
import { TideScore } from "@/components/dashboard/tide-score";
import { OpportunityScore } from "@/components/scores/opportunity-score";
import { MoneyFlowExplorer } from "@/components/flows/money-flow-explorer";
import { SectionHeading } from "@/components/ui/section-heading";
import { DailyChangeSummary } from "@/components/dashboard/daily-change-summary";
import { EconomicSnapshot } from "@/components/dashboard/economic-snapshot";
import { loadTodayDashboard } from "@/lib/data/dashboard/live-overlays";
import {BeginnerBrief} from "@/components/guidance/beginner-brief";
import {buildTodayBrief} from "@/lib/guidance/beginner";
import type {Metadata} from "next";
import {unlistedMetadata} from "@/lib/frontier/seo";

// Retired TIDE page: still routable for old links, kept out of search (see UNLISTED_PAGES).
export const metadata:Metadata=unlistedMetadata("Today");

export const dynamic = "force-dynamic";

export default async function TodayPage() {
  const { dashboard, rows, btcOpportunity, capitalFlows, capitalFlowMeanings } = await loadTodayDashboard();
  const brief=buildTodayBrief(dashboard,btcOpportunity);
  return (
    <AppShell active="today">
      <div className="order-1"><EconomicRegime regime={dashboard.regime} asOf={dashboard.asOf} dataStatus={dashboard.dataStatus} /></div>
      <div className="order-2"><BeginnerBrief brief={brief}/></div>
      <section className="order-2 px-5 py-10 md:px-10 md:py-14" id="full-dashboard">
        <div className="mb-7 flex items-end justify-between">
          <div><p className="eyebrow">At a glance</p><h2 className="mt-2 text-2xl font-medium tracking-[-.04em]">Five major tides</h2></div>
          <p className="eyebrow hidden md:block">Score out of 100</p>
        </div>
        <div className="grid md:grid-cols-5">
          {dashboard.tides.map((tide, index) => <TideScore key={tide.id} tide={tide} index={index} />)}
        </div>
      </section>
      <div className="order-3"><OpportunityScore score={btcOpportunity} /></div>
      <section className="order-5 px-5 py-12 md:order-4 md:px-10 md:py-16">
        <SectionHeading index="04" eyebrow="Capital rotation" title="Where is money going?" />
        <p className="mb-8 max-w-2xl text-sm leading-6 text-muted">Directional estimates synthesized from market proxies. These are not measured dollar flows.</p>
        <MoneyFlowExplorer datasets={capitalFlows} meanings={capitalFlowMeanings} initial="7D" todayLabel/>
      </section>
      <section className="order-4 px-5 py-12 md:order-5 md:px-10 md:py-16">
        <SectionHeading index="05" eyebrow="Change intelligence" title="What changed?" />
        <DailyChangeSummary />
      </section>
      <section className="order-6 px-5 py-12 md:px-10 md:py-16">
        <SectionHeading index="06" eyebrow="Key observations" title="Economic snapshot" aside={<p className="eyebrow hidden md:block">Mock observations · As of Aug 26</p>} />
        <EconomicSnapshot rows={rows}/>
      </section>
    </AppShell>
  );
}
