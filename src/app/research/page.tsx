import { ChartPlaceholder } from "@/components/charts/chart-placeholder";
import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/layout/page-header";
import { SectionHeading } from "@/components/ui/section-heading";
import {BeginnerBrief} from "@/components/guidance/beginner-brief";
import {researchBrief} from "@/lib/guidance/beginner";
import type {Metadata} from "next";
import {unlistedMetadata} from "@/lib/frontier/seo";

// Retired TIDE page: still routable for old links, kept out of search (see UNLISTED_PAGES).
export const metadata:Metadata=unlistedMetadata("Research");

const studies = ["Global M2 vs BTC","Real yields vs BTC","DXY vs BTC","Liquidity vs Nasdaq","Mortgage rates vs housing sales","Unemployment change vs recession risk","Inflation change vs Fed policy"];
const labs = ["Correlations","Lag analysis","Event studies","Backtesting","Prediction history","Model performance"];
export default function ResearchPage(){return <AppShell active="research"><PageHeader eyebrow="Quantitative laboratory" title="Research" description="A point-in-time research workspace for testing macro relationships without look-ahead bias. Machine learning and predictive claims are intentionally out of scope for V1." status="Status · Architecture prepared"/><BeginnerBrief brief={researchBrief}/><section className="px-5 py-12 md:px-10 md:py-14" id="full-dashboard"><SectionHeading eyebrow="Research modules" title="Methods"/><div className="grid border-y hairline sm:grid-cols-2 lg:grid-cols-3">{labs.map((x,i)=><div key={x} className="min-h-40 border-b border-r bg-surface hairline p-5"><p className="eyebrow">0{i+1}</p><h3 className="mt-8 text-xl font-medium tracking-tight">{x}</h3><p className="eyebrow mt-3">Prepared · no results yet</p></div>)}</div></section><section className="px-5 py-12 md:px-10 md:py-14"><SectionHeading eyebrow="Study queue" title="Priority relationships"/><div className="grid border-t hairline sm:grid-cols-2">{studies.map(x=><div key={x} className="flex items-center justify-between border-b bg-surface px-4 py-4 hairline sm:pr-8"><span>{x}</span><span className="eyebrow">Queued</span></div>)}</div></section><section className="px-5 py-12 md:px-10 md:py-14"><ChartPlaceholder title="Select a study" subtitle="Results remain empty until validated, time-aligned observations and release dates are available."/></section></AppShell>}
