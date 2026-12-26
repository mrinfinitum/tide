import { ChartPlaceholder } from "@/components/charts/chart-placeholder";
import { MetricGrid } from "@/components/indicators/metric-grid";
import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/layout/page-header";
import { ScoreHero } from "@/components/scores/score-hero";
import { SignalContributionList } from "@/components/scores/signal-contribution-list";
import { SectionHeading } from "@/components/ui/section-heading";
import { TimeframeTabs } from "@/components/ui/timeframe-tabs";
import { loadInternationalLiquidityData,loadLiquidityPageData } from "@/lib/data/dashboard/live-overlays";
import {BeginnerBrief} from "@/components/guidance/beginner-brief";
import {buildScoreBrief} from "@/lib/guidance/beginner";
import type {Metadata} from "next";
import {unlistedMetadata} from "@/lib/frontier/seo";

// Retired TIDE page: still routable for old links, kept out of search (see UNLISTED_PAGES).
export const metadata:Metadata=unlistedMetadata("Liquidity");

export const dynamic = "force-dynamic";

export default async function LiquidityPage() { const [{metrics:liquidityMetrics,score},internationalMetrics]=await Promise.all([loadLiquidityPageData(),loadInternationalLiquidityData()]); const shown=score??{score:74,state:"Expanding",tone:"positive" as const,description:"Live score unavailable; showing the typed mock fallback.",contributions:[],confidence:undefined,version:undefined}; const brief=buildScoreBrief("liquidity",shown);const liveInternational=internationalMetrics.filter((item)=>item.freshness!=="unavailable").length; return <AppShell active="liquidity"><PageHeader eyebrow="Money & credit" title="Liquidity" description="Track how money and central-bank balance sheets are changing across the United States, Euro Area, and Japan. China remains unavailable until a current official source is connected." status={`U.S. liquidity · ${shown.state} · ${liveInternational} international series connected`}/><BeginnerBrief brief={brief}/><div id="full-dashboard"><ScoreHero label="U.S. Liquidity Score" score={shown.score} state={shown.state} tone={shown.tone} description={shown.description} confidence={shown.confidence} version={shown.version}>{shown.contributions.length>0&&<SignalContributionList contributions={shown.contributions}/>}</ScoreHero></div><section className="px-5 py-12 md:px-10 md:py-14"><SectionHeading eyebrow="International liquidity" title="Europe, Japan & China" aside={<p className="eyebrow hidden md:block">Local-currency direction · No FX aggregate yet</p>}/><p className="mb-8 max-w-3xl text-base leading-7 text-muted">Broad-money growth shows whether the amount of money is expanding. Central-bank assets show whether policy balance sheets are adding or removing liquidity. TIDE labels old releases as stale instead of treating them as current.</p><MetricGrid metrics={internationalMetrics}/><p className="mt-6 max-w-3xl text-sm leading-6 text-muted">These regional series are not yet combined into a Global Liquidity Score. A defensible aggregate requires current China data, currency conversion, weighting rules, and point-in-time tests.</p></section><section className="px-5 py-12 md:px-10 md:py-14"><SectionHeading eyebrow="Global liquidity vs Bitcoin" title="Liquidity transmission" aside={<TimeframeTabs labels={["0D","30D","60D","90D"]}/>} /><ChartPlaceholder title="Global liquidity vs Bitcoin" subtitle="No correlation or lag estimate is shown until comparable point-in-time histories are available."/></section><section className="px-5 py-12 md:px-10 md:py-14"><SectionHeading eyebrow="U.S. liquidity" title="System components"/><MetricGrid metrics={liquidityMetrics}/></section></AppShell> }
