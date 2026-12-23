import Link from "next/link";
import {AppShell} from "@/components/layout/app-shell";
import {PageHeader} from "@/components/layout/page-header";
import {SectionHeading} from "@/components/ui/section-heading";
import {CategoryGrid} from "@/components/threat/category-grid";
import {ContributionList} from "@/components/threat/contribution-list";
import {ExposureGrid} from "@/components/threat/exposure-grid";
import {FeedStatus} from "@/components/threat/feed-status";
import {ThreatHero} from "@/components/threat/threat-hero";
import {TrendLine} from "@/components/threat/trend-line";
import {THREAT_INDEX_CONFIG} from "@/lib/threat/engine";
import {loadThreatDashboard} from "@/lib/threat/live";
import {NEWS_SOURCES} from "@/lib/threat/sources";

export const dynamic="force-dynamic";

export default async function ThreatPage(){
  const {index,history,feeds,exposure,tagger,error}=await loadThreatDashboard();
  const config=THREAT_INDEX_CONFIG;
  return <AppShell active="threat">
    <PageHeader eyebrow="AI threat intelligence" title="Threat" description="How much measurable pressure AI is putting on people, work, and critical systems this week, built from news, incident reports, and official sources, and scored transparently." status={`${NEWS_SOURCES.length} sources · ${index?.counts.storiesInWindow??0} classified stories in window`}/>
    <ThreatHero index={index} feeds={feeds} error={error}/>
    {index&&<section className="px-5 py-12 md:px-10 md:py-16"><SectionHeading index="01" eyebrow="Threat categories" title="Where the pressure is coming from"/><CategoryGrid components={index.components}/></section>}
    <section className="bg-surface px-5 py-12 md:px-10 md:py-16"><SectionHeading index="02" eyebrow="Trend" title="Threat Index over 30 days"/><TrendLine points={history}/></section>
    {index&&<section className="px-5 py-12 md:px-10 md:py-16"><SectionHeading index="03" eyebrow="Evidence" title="Stories moving the index" aside={<Link href="/news" className="eyebrow hidden underline decoration-line underline-offset-4 sm:block">All news →</Link>}/><ContributionList contributions={index.contributions}/></section>}
    <section className="bg-surface px-5 py-12 md:px-10 md:py-16"><SectionHeading index="04" eyebrow="Economic exposure" title="Is it showing up in the data?"/><p className="mb-7 max-w-3xl text-sm leading-6 text-muted">News pressure is a leading signal; official statistics are lagging. These FRED series show whether AI disruption is reaching jobs and markets. TIDE does not attribute their moves to AI.</p><ExposureGrid metrics={exposure}/><p className="mt-5 text-xs leading-5 text-muted">See <Link href="/ai" className="underline">AI Capital</Link> and <Link href="/markets" className="underline">Markets</Link> for the money behind the buildout.</p></section>
    <section className="px-5 py-12 md:px-10 md:py-16"><SectionHeading index="05" eyebrow="Method" title="How the index is built"/>
      <div className="grid gap-8 text-sm leading-6 text-muted md:grid-cols-3">
        <div><p className="eyebrow text-ink">1 · Collect</p><p className="mt-2">Stories are pulled from tech press, arXiv safety research, global aggregators, the Armageddon Clock briefing, the AI Incident Database, CISA, NIST, and company feeds. Each keeps its source, publication time, and the time TIDE first saw it.</p></div>
        <div><p className="eyebrow text-ink">2 · Tag</p><p className="mt-2">{tagger.kind==="claude"?"Claude reads each story once and returns structured tags: relevance, stage, and up to three threat categories with a 0–4 severity. Tags are stored with the model name and prompt version.":"Free keyword rules tag each story with a stage and up to three threat categories. Severity runs 1–3: one matched phrase is Low, two or more is Moderate, and a reported incident or confirmed harm adds a step. Keywords never assign Critical. Tags are stored with the rule version and the phrases that matched."}</p></div>
        <div><p className="eyebrow text-ink">3 · Score</p><p className="mt-2">Each tag contributes severity × stage × source × recency (half-life {config.halfLifeDays} days). Category pressure saturates toward 100. The index is {config.breadthShare} × weighted breadth + {config.peakShare} × the hottest category. No model is involved in this step.</p></div>
      </div>
    </section>
    <section className="bg-surface px-5 py-12 md:px-10 md:py-16"><SectionHeading index="06" eyebrow="Source health" title="Feeds"/><FeedStatus feeds={feeds}/></section>
  </AppShell>;
}
