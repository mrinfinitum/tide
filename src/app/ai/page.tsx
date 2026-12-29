import type {Metadata} from "next";
import {EconomyTabs} from "@/components/economy/economy-tabs";
import {AiImpact} from "@/components/ai/ai-impact";
import Link from "next/link";
import {CapexBars} from "@/components/ai/capex-bars";
import {NewsDeskLink} from "@/components/news/news-desk-link";
import {ProjectPipeline} from "@/components/ai/project-pipeline";
import {SpendingMap} from "@/components/ai/spending-map";
import {AppShell} from "@/components/layout/app-shell";
import {PageHero} from "@/components/layout/page-hero";
import {SectionHeading} from "@/components/ui/section-heading";
import {AiIndexPanel} from "@/components/markets/ai-index-panel";
import {MetricGrid} from "@/components/indicators/metric-grid";
import {LeadMetricPanel} from "@/components/indicators/lead-metric-panel";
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

export const metadata:Metadata=pageMetadata({title:"AI capital",description:"Where AI's money goes: what the largest builders spend, the projects it pays for and how markets price it, from SEC filings, company disclosures and official statistics.",path:"/ai"});

export const dynamic="force-dynamic";

export default async function AiPage(){
  const [indexData,economy]=await Promise.all([loadAiIndexView(),loadAiEconomy()]);
  const insight=interpretAiCapital(aiCapitalProjects,energyInfrastructureProjects);
  const brief=buildAiBrief(insight);
  const total=economy.capex.find((metric)=>metric.id==="capex-total");
  return <AppShell active="economy">
    <JsonLd data={sectionGraph("/ai","WebPage")}/>
    <EconomyTabs active="ai"/>
    <PageHero tone="blue" eyebrow="Live signals · Where AI's money goes" title="AI capital"
      lede={<p>What the largest AI builders spend, the data centers and chips it pays for, and how markets price it. From SEC filings, company disclosures and official statistics; overlapping commitments are never added into one total.</p>}
      stats={[{value:total?.value??"—",label:`Spent by the ${economy.byCompany.length||"largest"} builders, 12 mo`},{value:aiCapitalProjects.length,label:"Programs tracked"},{value:insight.underway,label:"Underway"}]}
      note={total?.freshness==="stale"?<span className="!text-[#ff8a9a]">A builder&apos;s newest quarter is overdue; its figure is marked stale.</span>:total?.change?`Combined spending: ${total.change}.`:undefined}
      visual={<CapexBars rows={economy.byCompany}/>}/>
    <NewsDeskLink href="/news?topic=ai-industry" topic="AI money" label="AI industry news"/>
    <BeginnerBrief brief={brief}/>

    <section className="page-section" id="full-dashboard"><SectionHeading index="01" eyebrow="SEC filings" title="What the biggest builders are spending"/>
      <LeadMetricPanel metrics={economy.capex} logos kicker="Capital spending, as filed" empty="No filings are stored yet. Capital spending arrives with the daily fetch from SEC EDGAR."/>
      <p className="meta mt-4 px-1">Cash paid for property and equipment (servers, chips, buildings and land) in each company&rsquo;s cash-flow statement, quarter by quarter, as first filed with the SEC. Quarters reported only as year-to-date totals are the difference between consecutive totals. Fiscal quarters differ: Microsoft&rsquo;s year ends in June, Oracle&rsquo;s in May. This is all capital spending, not only AI.</p>
    </section>
    <section className="page-section"><SectionHeading index="02" eyebrow="Money map" title="What the spending is building"/><SpendingMap projects={aiCapitalProjects}/></section>
    <section className="page-section"><SectionHeading index="03" eyebrow="Capital buildout" title="Where the largest disclosed programs stand"/><ProjectPipeline projects={aiCapitalProjects}/><p className="meta mt-4 px-1">Commitments can overlap across corporate programs and supply agreements. TIDE intentionally does not sum them into a market total.</p></section>
    <section className="page-section"><SectionHeading index="04" eyebrow="Official statistics" title="Chips, hosting and software"/>
      {economy.industry.length?<MetricGrid metrics={economy.industry} columns={3}/>:<p className="card p-6 text-sm text-muted">These series are not stored yet. They arrive with the daily FRED fetch.</p>}
      <p className="meta mt-4 px-1">US Federal Reserve, Bureau of Labor Statistics, Census Bureau and Bureau of Economic Analysis series, through FRED. Each card shows the series and the period of its newest observation.</p>
    </section>
    <section className="page-section"><SectionHeading index="05" eyebrow="Market view" title="How AI-heavy stocks are priced" aside={<a href="https://fred.stlouisfed.org/series/NASDAQ100" target="_blank" rel="noreferrer" className="pill pill-sm hidden sm:inline-flex">FRED source</a>}/><p className="mb-6 max-w-3xl px-1 text-sm leading-6 text-muted">The Nasdaq-100 holds most of the large companies building and selling AI. Comparing it with the S&amp;P 500 shows whether markets are paying a premium for that exposure. Index level only, not individual stocks, and not an investment recommendation.</p><AiIndexPanel view={indexData.view} error={indexData.error}/><p className="meta mt-4 px-1">Daily closing values from FRED (Federal Reserve Bank of St. Louis), updated by the daily ingestion job. Changes use the latest close on or before each window start; gaps show as a dash rather than an estimate.</p></section>
    <section className="page-section"><SectionHeading index="06" eyebrow="What this means" title="Economy and crypto"/><AiImpact insight={insight} watch={false}/></section>
    <p className="meta px-1 pt-2">AI news and the companies&rsquo; own announcements are on the <Link href="/news" className="underline">News desk</Link>.</p>
    <EntityImageCredits slugs={companyImageSlugs([...aiCapitalProjects.flatMap((project)=>project.players),...economy.capex.map((metric)=>metric.label)])}/>
  </AppShell>;
}
