import { MetricGrid } from "@/components/indicators/metric-grid";
import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/layout/page-header";
import { ScoreHero } from "@/components/scores/score-hero";
import { SignalContributionList } from "@/components/scores/signal-contribution-list";
import { SectionHeading } from "@/components/ui/section-heading";
import { loadMarketPageData } from "@/lib/data/dashboard/live-overlays";
import {BeginnerBrief} from "@/components/guidance/beginner-brief";
import {buildScoreBrief} from "@/lib/guidance/beginner";

export const dynamic = "force-dynamic";

export default async function MarketsPage() { const {metrics:marketMetrics,riskScore,financialScore}=await loadMarketPageData(); const risk=riskScore??{score:74,state:"Risk-On",tone:"positive" as const,description:"Live score unavailable; showing typed mock fallback.",contributions:[],confidence:undefined,version:undefined};const financial=financialScore??{score:68,state:"Easing",tone:"positive" as const,description:"Live score unavailable; showing typed mock fallback.",contributions:[],confidence:undefined,version:undefined};const brief=buildScoreBrief("markets",risk);return <AppShell active="markets"><PageHeader eyebrow="Cross-asset conditions" title="Markets" description="Risk participation, credit stress, rates, the broad dollar, and volatility translated into explainable market conditions." status={`Market state · ${risk.state}`}/><BeginnerBrief brief={brief}/><div className="grid gap-2 md:gap-3 lg:grid-cols-2" id="full-dashboard"><ScoreHero label="Risk Appetite" score={risk.score} state={risk.state} tone={risk.tone} description={risk.description} confidence={risk.confidence} version={risk.version}>{risk.contributions.length>0&&<SignalContributionList contributions={risk.contributions}/>}</ScoreHero><ScoreHero label="Financial Conditions" score={financial.score} state={financial.state} tone={financial.tone} description={financial.description} confidence={financial.confidence} version={financial.version}>{financial.contributions.length>0&&<SignalContributionList contributions={financial.contributions}/>}</ScoreHero></div><section className="px-6 py-12 md:px-10 md:py-14"><SectionHeading eyebrow="Market dashboard" title="Cross-asset signals"/><MetricGrid metrics={marketMetrics}/></section></AppShell> }
