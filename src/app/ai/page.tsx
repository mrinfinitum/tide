import type {Metadata} from "next";
import {EconomyTabs} from "@/components/economy/economy-tabs";
import {AiImpact} from "@/components/ai/ai-impact";
import {AiNewsFeed} from "@/components/ai/ai-news-feed";
import Link from "next/link";
import {StoryCard,StoryGrid} from "@/components/news/news-desk";
import {loadCapitalNews} from "@/lib/news/capital-news-live";
import {currentTimeMs} from "@/lib/frontier/timeline";
import {MilestoneProgress} from "@/components/ai/milestone-progress";
import {ProjectPipeline} from "@/components/ai/project-pipeline";
import {SpendingMap} from "@/components/ai/spending-map";
import {AppShell} from "@/components/layout/app-shell";
import {PageHero} from "@/components/layout/page-hero";
import {SectionHeading} from "@/components/ui/section-heading";
import {AiIndexPanel} from "@/components/markets/ai-index-panel";
import {loadAiIndustryNews} from "@/lib/data/providers/ai-news";
import {MetricGrid} from "@/components/indicators/metric-grid";
import {companyImageSlugs} from "@/components/brand/company-mark";
import {EntityImageCredits} from "@/components/frontier/entity-avatar";
import {loadAiEconomy} from "@/lib/data/dashboard/live-overlays";
import {loadAiIndexView} from "@/lib/markets/ai-index-data";
import {aiCapitalProjects,energyInfrastructureProjects} from "@/lib/research/ai-capital-data";
import {interpretAiCapital} from "@/lib/research/ai-capital-insights";
import {BeginnerBrief} from "@/components/guidance/beginner-brief";
import {buildAiBrief} from "@/lib/guidance/beginner";
import {pageMetadata} from "@/lib/frontier/seo";
import {JsonLd} from "@/components/frontier/json-ld";
import {sectionGraph} from "@/lib/frontier/structured-data";

export const metadata:Metadata=pageMetadata({title:"AI capital",description:"Where AI money is going: hyperscaler spending, chips and the data-center buildout, from public filings and FRED.",path:"/ai"});

export const dynamic="force-dynamic";

export default async function AiPage(){
  const [news,capitalNews,indexData,economy]=await Promise.all([loadAiIndustryNews(),loadCapitalNews(),loadAiIndexView(),loadAiEconomy()]);
  const nowMs=currentTimeMs();
  const insight=interpretAiCapital(aiCapitalProjects,energyInfrastructureProjects);
  const brief=buildAiBrief(insight);
  const liveIndexes=indexData.view.indexes.filter((index)=>index.status==="live").length;
  return <AppShell active="economy">
    <JsonLd data={sectionGraph("/ai","WebPage")}/>
    <EconomyTabs active="ai"/>
    <PageHero collage="ai" tone="blue" eyebrow="Live signals · AI capital" title="AI capital"
      lede={<p>Follow AI capital commitments, data-center construction, spending priorities, industry news, and how AI-heavy stocks are priced against the broad market.</p>}
      stats={[{value:aiCapitalProjects.length,label:"Sourced programs"},{value:insight.underway,label:"Underway"},{value:`${liveIndexes}/${indexData.view.indexes.length}`,label:"Indexes live"}]}
      visual={<div className="hero-inset">
        <p className="eyebrow kicker !text-inverse-muted [--kicker:var(--accent-from)]">AI money tide</p>
        <p className="mt-3 text-[15px] leading-7 text-inverse-muted">Capital is moving from announcements into campuses, chips, networking, cooling, and skilled construction. TIDE tracks disclosed milestones—not invented completion percentages.</p>
        <div className="mt-6"><MilestoneProgress stage="construction" inverse/></div>
        <p className="meta mt-3 !text-inverse-muted">Illustrative stage key only. Each project below shows its own verified current milestone. {insight.trackedProjects} programs tracked.</p>
      </div>}/>
    <BeginnerBrief brief={brief}/>

    <section className="page-section" id="ai-money-news"><SectionHeading index="01" eyebrow="In the news" title="AI money this week" aside={<Link href="/news" className="pill pill-sm hidden sm:inline-flex">All news →</Link>}/>
      {capitalNews.error?<p className="card p-6 text-sm text-muted">These stories could not be loaded right now.</p>
        :capitalNews.rows.length===0?<p className="card p-6 text-sm text-muted">No story about AI spending with a photo or a summary has been stored in the last week.</p>
        :<StoryGrid>{capitalNews.rows.map((row)=><StoryCard key={row.id} row={row} now={nowMs}/>)}</StoryGrid>}
      <p className="meta mt-4 px-1">Stories from the news desk in the last 7 days that mention data centers, capital spending, chips, funding or valuations, and came with the publisher&rsquo;s photo or a summary. Each opens its story page, which links to the publisher.</p>
    </section>
    <section className="page-section"><SectionHeading index="02" eyebrow="From the companies" title="What the AI companies are announcing" aside={<span className="pill pill-sm hidden text-muted sm:inline-flex">Refreshes every 5 min</span>}/><AiNewsFeed items={news}/><p className="meta mt-4 px-1">Posts and pictures come directly from the OpenAI, Google AI, Microsoft AI and NVIDIA news feeds; OpenAI&rsquo;s feed sends no pictures. These are the companies&rsquo; own announcements, not Frontier Drift&rsquo;s view.</p></section>

    <section className="page-section" id="full-dashboard"><SectionHeading index="03" eyebrow="Capital buildout" title="Where the largest disclosed programs stand"/><ProjectPipeline projects={aiCapitalProjects}/><p className="meta mt-4 px-1">Commitments can overlap across corporate programs and supply agreements. TIDE intentionally does not sum them into a market total.</p></section>
    <section className="page-section"><SectionHeading index="04" eyebrow="SEC filings" title="What the biggest builders are spending"/>
      {economy.capex.length?<MetricGrid metrics={economy.capex} columns={3} logos/>:<p className="card p-6 text-sm text-muted">No filings are stored yet. Capital spending arrives with the daily fetch from SEC EDGAR.</p>}
      <p className="meta mt-4 px-1">Cash paid for property and equipment (servers, chips, buildings and land) in each company&rsquo;s cash-flow statement, quarter by quarter, as first filed with the SEC. Quarters reported only as year-to-date totals are the difference between consecutive totals. Fiscal quarters differ: Microsoft&rsquo;s year ends in June, Oracle&rsquo;s in May. This is all capital spending, not only AI.</p>
    </section>
    <section className="page-section"><SectionHeading index="05" eyebrow="Official statistics" title="Chips, hosting and software"/>
      {economy.industry.length?<MetricGrid metrics={economy.industry} columns={3}/>:<p className="card p-6 text-sm text-muted">These series are not stored yet. They arrive with the daily FRED fetch.</p>}
      <p className="meta mt-4 px-1">US Federal Reserve, Bureau of Labor Statistics, Census Bureau and Bureau of Economic Analysis series, through FRED. Each card shows the series and the period of its newest observation.</p>
    </section>
    <section className="page-section"><SectionHeading index="06" eyebrow="Money map" title="What the spending is building"/><SpendingMap projects={aiCapitalProjects}/></section>
    <section className="page-section"><SectionHeading index="07" eyebrow="What this means" title="Economy and crypto"/><AiImpact insight={insight}/></section>
    <section className="page-section"><SectionHeading index="08" eyebrow="Market view" title="How AI-heavy stocks are priced" aside={<a href="https://fred.stlouisfed.org/series/NASDAQ100" target="_blank" rel="noreferrer" className="pill pill-sm hidden sm:inline-flex">FRED source</a>}/><p className="mb-6 max-w-3xl px-1 text-sm leading-6 text-muted">The Nasdaq-100 holds most of the large companies building and selling AI. Comparing it with the S&amp;P 500 shows whether markets are paying a premium for that exposure. Index level only, not individual stocks, and not an investment recommendation.</p><AiIndexPanel view={indexData.view} error={indexData.error}/><p className="meta mt-4 px-1">Daily closing values from FRED (Federal Reserve Bank of St. Louis), updated by the daily ingestion job. Changes use the latest close on or before each window start; gaps show as a dash rather than an estimate.</p></section>
    <EntityImageCredits slugs={companyImageSlugs([...aiCapitalProjects.flatMap((project)=>project.players),...economy.capex.map((metric)=>metric.label)])}/>
  </AppShell>;
}
