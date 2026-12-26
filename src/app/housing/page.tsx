import { ChartPlaceholder } from "@/components/charts/chart-placeholder";
import { MetricGrid } from "@/components/indicators/metric-grid";
import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/layout/page-header";
import { ScoreHero } from "@/components/scores/score-hero";
import { SignalContributionList } from "@/components/scores/signal-contribution-list";
import { SectionHeading } from "@/components/ui/section-heading";
import { loadHousingPageData } from "@/lib/data/dashboard/live-overlays";
import {BeginnerBrief} from "@/components/guidance/beginner-brief";
import {buildScoreBrief} from "@/lib/guidance/beginner";
import type {Metadata} from "next";
import {unlistedMetadata} from "@/lib/frontier/seo";

// Retired TIDE page: still routable for old links, kept out of search (see UNLISTED_PAGES).
export const metadata:Metadata=unlistedMetadata("Housing");

export const dynamic = "force-dynamic";

export default async function HousingPage() { const {metrics:housingMetrics,score} = await loadHousingPageData(); const shown=score??{score:44,state:"Cooling",tone:"negative" as const,description:"Live score unavailable; showing the typed mock fallback.",contributions:[],confidence:undefined,version:undefined};const brief=buildScoreBrief("housing",shown); return <AppShell active="housing"><PageHeader eyebrow="Residential conditions" title="Housing" description="Supply is gradually returning and borrowing costs are easing at the margin, but affordability remains the dominant constraint." status={`Housing state · ${shown.state}`}/><BeginnerBrief brief={brief}/><div id="full-dashboard"><ScoreHero label="Housing Tide" score={shown.score} state={shown.state} tone={shown.tone} description={shown.description} confidence={shown.confidence} version={shown.version}>{shown.contributions.length>0&&<SignalContributionList contributions={shown.contributions}/>}</ScoreHero></div><section className="grid border-b hairline md:grid-cols-2"><div className="signal-positive p-5 md:p-10"><p className="eyebrow text-ink">Buyer power · typed mock</p><p className="number mt-4 text-7xl">62</p><p className="positive mt-3 text-sm font-semibold">Improving ↑</p></div><div className="signal-negative border-t hairline p-5 md:border-l md:border-t-0 md:p-10"><p className="eyebrow text-ink">Seller power · typed mock</p><p className="number mt-4 text-7xl">48</p><p className="negative mt-3 text-sm font-semibold">Declining ↓</p></div></section><section className="px-5 py-12 md:px-10 md:py-14"><SectionHeading eyebrow="Housing cycle" title="Who is gaining power?"/><ChartPlaceholder title="Buyer conditions are improving" subtitle="Mortgage rates ↓ · Inventory ↑ · Sales → · Price growth ↓. A live history will appear after official sources are connected." timeframes={["1Y","3Y","5Y"]}/></section><section className="px-5 py-12 md:px-10 md:py-14"><SectionHeading eyebrow="Housing indicators" title="Market structure"/><MetricGrid metrics={housingMetrics}/></section></AppShell> }
