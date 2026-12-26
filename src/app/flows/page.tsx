import { MoneyFlowExplorer } from "@/components/flows/money-flow-explorer";
import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/layout/page-header";
import { SectionHeading } from "@/components/ui/section-heading";
import { loadCapitalFlowDatasets } from "@/lib/data/dashboard/flow-live";
import {BeginnerBrief} from "@/components/guidance/beginner-brief";
import {buildFlowBrief} from "@/lib/guidance/beginner";
import type {Metadata} from "next";
import {unlistedMetadata} from "@/lib/frontier/seo";

// Retired TIDE page: still routable for old links, kept out of search (see UNLISTED_PAGES).
export const metadata:Metadata=unlistedMetadata("Money flows");

export const dynamic="force-dynamic";

export default async function FlowsPage() { const {detailed,meanings}=await loadCapitalFlowDatasets();const leader=detailed["7D"].find((flow)=>flow.leader);const brief=buildFlowBrief(meanings["7D"]);return <AppShell active="flows"><PageHeader eyebrow="Capital rotation" title="Where is money going?" description="Directional flow estimates combine multiple market proxies. They describe momentum and positioning, not fabricated dollar totals." status={leader?`7D proxy leader · ${leader.label}`:"Live proxy coverage limited"}/><BeginnerBrief brief={brief}/><section className="px-5 py-12 md:px-10 md:py-14" id="full-dashboard"><SectionHeading eyebrow="Cross-asset map" title="Capital flow direction"/><MoneyFlowExplorer datasets={detailed} meanings={meanings} initial="7D" showDetails/><div className="mt-7 flex flex-wrap gap-8 text-sm text-muted"><span><b className="font-mono text-ink">Direction</b> proxy movement</span><span><b className="font-mono text-ink">Strength</b> normalized signal agreement</span><span><b className="font-mono text-ink">Confidence</b> data coverage and agreement</span></div><p className="mt-5 max-w-3xl text-sm leading-6 text-muted">These are analytical proxy estimates based on price, yield, spread, supply, and activity changes. They are not measured fund-flow totals and should not be interpreted as transactions or guarantees.</p></section></AppShell> }
