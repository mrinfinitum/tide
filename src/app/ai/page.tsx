import type {Metadata} from "next";
import {AiImpact} from "@/components/ai/ai-impact";
import {AiNewsFeed} from "@/components/ai/ai-news-feed";
import {MilestoneProgress} from "@/components/ai/milestone-progress";
import {ProjectPipeline} from "@/components/ai/project-pipeline";
import {SpendingMap} from "@/components/ai/spending-map";
import {AppShell} from "@/components/layout/app-shell";
import {PageHeader} from "@/components/layout/page-header";
import {SectionHeading} from "@/components/ui/section-heading";
import {AiIndexPanel} from "@/components/markets/ai-index-panel";
import {loadAiIndustryNews} from "@/lib/data/providers/ai-news";
import {loadAiIndexView} from "@/lib/markets/ai-index-data";
import {aiCapitalProjects,energyInfrastructureProjects} from "@/lib/research/ai-capital-data";
import {interpretAiCapital} from "@/lib/research/ai-capital-insights";
import {BeginnerBrief} from "@/components/guidance/beginner-brief";
import {sentenceCase} from "@/lib/ui/text";
import {buildAiBrief} from "@/lib/guidance/beginner";

export const metadata:Metadata={title:"AI capital",description:"Where AI money is going: hyperscaler spending, chips and the data-centre buildout, from public filings and FRED.",alternates:{canonical:"/ai"}};

export const dynamic="force-dynamic";

export default async function AiPage(){
  const [news,indexData]=await Promise.all([loadAiIndustryNews(),loadAiIndexView()]);
  const insight=interpretAiCapital(aiCapitalProjects,energyInfrastructureProjects);
  const brief=buildAiBrief(insight);
  const liveIndexes=indexData.view.indexes.filter((index)=>index.status==="live").length;
  return <AppShell active="ai">
    <PageHeader eyebrow="AI capital intelligence" title="AI Capital" description="Follow AI capital commitments, data-center construction, spending priorities, industry news, and how AI-heavy stocks are priced against the broad market." status={`${aiCapitalProjects.length} sourced programs · ${liveIndexes} of ${indexData.view.indexes.length} market indexes live`}/>
    <BeginnerBrief brief={brief}/>
    <section className="glow-panel grid gap-10 px-6 py-10 md:grid-cols-[1fr_.8fr] md:px-10 md:py-14" id="full-dashboard">
      <div><p className="tag !bg-white !text-black">AI money tide</p><h2 className="mt-5 max-w-4xl text-[clamp(1.9rem,3.2vw,2.9rem)] display">{sentenceCase(insight.state)}</h2><p className="mt-6 max-w-3xl text-lg leading-8 text-inverse-muted">Capital is moving from announcements into campuses, chips, networking, cooling, and skilled construction. TIDE tracks disclosed milestones—not invented completion percentages.</p></div>
      <div className="flex flex-col justify-end"><div className="grid grid-cols-2 gap-2"><div className="rounded-2xl bg-white/[.06] p-4 ring-1 ring-white/10"><p className="number text-4xl md:text-5xl">{insight.underway}</p><p className="eyebrow mt-2 !text-inverse-muted">Programs underway</p></div><div className="rounded-2xl bg-white/[.06] p-4 ring-1 ring-white/10"><p className="number text-4xl md:text-5xl">{insight.trackedProjects}</p><p className="eyebrow mt-2 !text-inverse-muted">Programs tracked</p></div></div><div className="mt-7"><MilestoneProgress stage="construction" inverse/></div><p className="mt-3 text-xs leading-5 text-inverse-muted">Illustrative stage key only. Each project below shows its own verified current milestone.</p></div>
    </section>

    <section className="px-6 py-14 md:px-10 md:py-20"><SectionHeading index="01" eyebrow="Capital buildout" title="Where the largest disclosed programs stand"/><ProjectPipeline projects={aiCapitalProjects}/><p className="mt-5 text-xs leading-5 text-muted">Commitments can overlap across corporate programs and supply agreements. TIDE intentionally does not sum them into a market total.</p></section>
    <section className="px-6 py-14 md:px-10 md:py-20"><SectionHeading index="02" eyebrow="Money map" title="What the spending is building"/><SpendingMap projects={aiCapitalProjects}/></section>
    <section className="px-6 py-14 md:px-10 md:py-20"><SectionHeading index="03" eyebrow="What this means" title="Economy and crypto"/><AiImpact insight={insight}/></section>
    <section className="px-6 py-14 md:px-10 md:py-20"><SectionHeading index="04" eyebrow="Official news feeds" title="AI industry now" aside={<span className="pill hidden !text-[12px] text-muted sm:inline-flex">Refreshes every 5 min</span>}/><AiNewsFeed items={news}/><p className="mt-5 text-xs leading-5 text-muted">Headlines come directly from OpenAI, Google AI, Microsoft AI, and NVIDIA RSS feeds. Editorial publication is not TIDE endorsement.</p></section>
    <section className="px-6 py-14 md:px-10 md:py-20"><SectionHeading index="05" eyebrow="Market view" title="How AI-heavy stocks are priced" aside={<a href="https://fred.stlouisfed.org/series/NASDAQ100" target="_blank" rel="noreferrer" className="pill hidden sm:inline-flex">FRED source ↗</a>}/><p className="mb-7 max-w-3xl text-sm leading-6 text-muted">The Nasdaq-100 holds most of the large companies building and selling AI. Comparing it with the S&amp;P 500 shows whether markets are paying a premium for that exposure. Index level only, not individual stocks, and not an investment recommendation.</p><AiIndexPanel view={indexData.view} error={indexData.error}/><p className="mt-5 text-xs leading-5 text-muted">Daily closing values from FRED (Federal Reserve Bank of St. Louis), updated by the daily ingestion job. Changes use the latest close on or before each window start; gaps show as a dash rather than an estimate.</p></section>
  </AppShell>;
}
