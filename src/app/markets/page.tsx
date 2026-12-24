import type {Metadata} from "next";
import { MetricGrid } from "@/components/indicators/metric-grid";
import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/layout/page-header";
import { ScoreHero } from "@/components/scores/score-hero";
import { ScoreUnavailable } from "@/components/scores/score-unavailable";
import { SignalContributionList } from "@/components/scores/signal-contribution-list";
import { SectionHeading } from "@/components/ui/section-heading";
import { loadMarketPageData } from "@/lib/data/dashboard/live-overlays";
import {BeginnerBrief} from "@/components/guidance/beginner-brief";
import {buildScoreBrief,buildUnavailableScoreBrief} from "@/lib/guidance/beginner";

export const metadata:Metadata={title:"Markets",description:"Market signals tied to AI and technology, with sources and timestamps.",alternates:{canonical:"/markets"}};

export const dynamic = "force-dynamic";

// A missing live score renders as unavailable. No placeholder values are substituted.
export default async function MarketsPage() {
  const {metrics:marketMetrics,riskScore,financialScore}=await loadMarketPageData();
  const brief=riskScore?buildScoreBrief("markets",riskScore):buildUnavailableScoreBrief("markets");
  return <AppShell active="markets">
    <PageHeader eyebrow="Cross-asset conditions" title="Markets" description="Risk participation, credit stress, rates, the broad dollar, and volatility translated into explainable market conditions." status={`Market state · ${riskScore?.state??"Unavailable"}`}/>
    <BeginnerBrief brief={brief}/>
    <div className="grid gap-2 md:gap-3 lg:grid-cols-2" id="full-dashboard">
      {riskScore?<ScoreHero label="Risk Appetite" score={riskScore.score} state={riskScore.state} tone={riskScore.tone} description={riskScore.description} confidence={riskScore.confidence} version={riskScore.version}>{riskScore.contributions.length>0&&<SignalContributionList contributions={riskScore.contributions}/>}</ScoreHero>:<ScoreUnavailable label="Risk Appetite"/>}
      {financialScore?<ScoreHero label="Financial Conditions" score={financialScore.score} state={financialScore.state} tone={financialScore.tone} description={financialScore.description} confidence={financialScore.confidence} version={financialScore.version}>{financialScore.contributions.length>0&&<SignalContributionList contributions={financialScore.contributions}/>}</ScoreHero>:<ScoreUnavailable label="Financial Conditions"/>}
    </div>
    <section className="px-6 py-14 md:px-10 md:py-20"><SectionHeading eyebrow="Market dashboard" title="Cross-asset signals"/><MetricGrid metrics={marketMetrics}/></section>
  </AppShell>;
}
