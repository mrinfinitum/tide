import { MetricGrid } from "@/components/indicators/metric-grid";
import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/layout/page-header";
import { OpportunityScore } from "@/components/scores/opportunity-score";
import { SectionHeading } from "@/components/ui/section-heading";
import { loadBitcoinPageData } from "@/lib/data/dashboard/bitcoin-live";
import {BtcPriceTracker} from "@/components/bitcoin/btc-price-tracker";
import {BeginnerBrief} from "@/components/guidance/beginner-brief";
import {buildScoreBrief} from "@/lib/guidance/beginner";
import type {Metadata} from "next";
import {unlistedMetadata} from "@/lib/frontier/seo";

// Retired TIDE page: still routable for old links, kept out of search (see UNLISTED_PAGES).
export const metadata:Metadata=unlistedMetadata("Bitcoin");

export const dynamic="force-dynamic";

export default async function BitcoinPage() { const {metrics,opportunityScore,spotQuote,spotQuoteLive}=await loadBitcoinPageData();const brief=buildScoreBrief("bitcoin",opportunityScore??{score:50,state:"DATA UNAVAILABLE",tone:"neutral"});return <AppShell active="bitcoin"><PageHeader eyebrow="Digital monetary asset" title="Bitcoin" description="A transparent view of liquidity, valuation, positioning, network strength, and market structure. Analytical context only—never an order or guarantee." status={opportunityScore?`Live opportunity classification · ${opportunityScore.state}`:"Opportunity score unavailable"}/><BeginnerBrief brief={brief}/><div id="full-dashboard"><BtcPriceTracker initialQuote={spotQuote} initialLive={spotQuoteLive}/></div><OpportunityScore score={opportunityScore}/><section className="px-5 py-12 md:px-10 md:py-14"><SectionHeading eyebrow="Bitcoin dashboard" title="Market and network structure"/><MetricGrid metrics={metrics.filter((metric)=>metric.id!=="btc")}/></section><section className="px-5 pb-14 md:px-10"><div className="border-y bg-surface px-4 py-5 text-sm leading-7 text-muted hairline"><span className="eyebrow mr-5 text-ink">Coverage note</span>Coinbase supplies the 10-second spot tracker. Coin Metrics Community supplies daily network, valuation, exchange-balance, and core stablecoin data. ETF flows and derivatives metrics are unavailable in the verified free tier and are not estimated or included in the opportunity score.</div></section></AppShell> }
