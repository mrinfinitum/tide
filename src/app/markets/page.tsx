import type {Metadata} from "next";
import {EconomyTabs} from "@/components/economy/economy-tabs";
import { AppShell } from "@/components/layout/app-shell";
import { PageHero } from "@/components/layout/page-hero";
import {MarketTape} from "@/components/markets/market-tape";
import {MarketTicker} from "@/components/markets/market-ticker";
import {MarketBoard} from "@/components/markets/market-board";
import { ScoreHero } from "@/components/scores/score-hero";
import { ScoreUnavailable } from "@/components/scores/score-unavailable";
import { SignalContributionList } from "@/components/scores/signal-contribution-list";
import { SectionHeading } from "@/components/ui/section-heading";
import { loadMarketPageData } from "@/lib/data/dashboard/live-overlays";
import {BeginnerBrief} from "@/components/guidance/beginner-brief";
import {buildScoreBrief,buildUnavailableScoreBrief} from "@/lib/guidance/beginner";
import {pageMetadata} from "@/lib/frontier/seo";
import {JsonLd} from "@/components/frontier/json-ld";
import {sectionGraph} from "@/lib/frontier/structured-data";

export const metadata:Metadata=pageMetadata({title:"Markets",description:"Market signals tied to AI and technology, with sources and timestamps.",path:"/markets"});

export const dynamic = "force-dynamic";

// A missing live score renders as unavailable. No placeholder values are substituted.
export default async function MarketsPage() {
  const {metrics:marketMetrics,riskScore,financialScore}=await loadMarketPageData();
  const brief=riskScore?buildScoreBrief("markets",riskScore):buildUnavailableScoreBrief("markets");
  return <AppShell active="economy">
    <JsonLd data={sectionGraph("/markets","WebPage")}/>
    <EconomyTabs active="markets"/>
    <PageHero tone="blue" eyebrow="Live signals · Cross-asset conditions" title="Markets"
      lede={<p>Risk participation, credit stress, rates, the broad dollar, and volatility translated into explainable market conditions.</p>}
      stats={[{value:riskScore?.score??"—",label:"Risk appetite"},{value:financialScore?.score??"—",label:"Financial conditions"},{value:marketMetrics.length,label:"Live signals"}]}
      note={`Market state · ${riskScore?.state??"Unavailable"}. Scores run 0–100; each lists the signals behind it below.`}
      visual={<MarketTape metrics={marketMetrics}/>}/>
    <MarketTicker metrics={marketMetrics}/>
    <BeginnerBrief brief={brief}/>
    <div className="grid gap-2 lg:grid-cols-2" id="full-dashboard">
      {riskScore?<ScoreHero label="Risk Appetite" score={riskScore.score} state={riskScore.state} tone={riskScore.tone} description={riskScore.description} confidence={riskScore.confidence} version={riskScore.version}>{riskScore.contributions.length>0&&<SignalContributionList contributions={riskScore.contributions}/>}</ScoreHero>:<ScoreUnavailable label="Risk Appetite"/>}
      {financialScore?<ScoreHero label="Financial Conditions" score={financialScore.score} state={financialScore.state} tone={financialScore.tone} description={financialScore.description} confidence={financialScore.confidence} version={financialScore.version}>{financialScore.contributions.length>0&&<SignalContributionList contributions={financialScore.contributions}/>}</ScoreHero>:<ScoreUnavailable label="Financial Conditions"/>}
    </div>
    <section className="page-section"><SectionHeading index="01" eyebrow="Market dashboard" title="Cross-asset signals"/>{marketMetrics.length?<MarketBoard metrics={marketMetrics}/>:<p className="card p-6 text-muted">No market series have a stored observation right now, so nothing is shown in their place.</p>}</section>
  </AppShell>;
}
