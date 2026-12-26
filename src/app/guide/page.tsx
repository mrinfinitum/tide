import {PlaybookView} from "@/components/guidance/playbook-view";
import {PersonalGuideSetup} from "@/components/guidance/personal-guide-setup";
import {AppShell} from "@/components/layout/app-shell";
import {PageHeader} from "@/components/layout/page-header";
import {loadTodayDashboard} from "@/lib/data/dashboard/live-overlays";
import {buildInvestmentPlaybook} from "@/lib/guidance/beginner";
import type {Metadata} from "next";
import {unlistedMetadata} from "@/lib/frontier/seo";

// Retired TIDE page: still routable for old links, kept out of search (see UNLISTED_PAGES).
export const metadata:Metadata=unlistedMetadata("Guide");

export const dynamic="force-dynamic";

export default async function GuidePage(){
  const {dashboard,btcOpportunity}=await loadTodayDashboard();
  const playbook=buildInvestmentPlaybook(dashboard,btcOpportunity);
  return <AppShell active="guide"><PageHeader eyebrow="Beginner decision layer" title="My Guide" description="Combine personal guardrails with a plain-English translation of the current environment—without turning either into a trade command." status="Preferences saved only in this browser · no brokerage access"/><PersonalGuideSetup/><PlaybookView playbook={playbook}/></AppShell>;
}
