import type {Metadata} from "next";
import Link from "next/link";
import {AppShell} from "@/components/layout/app-shell";
import {SectionHeading} from "@/components/ui/section-heading";
import {CategoryGrid} from "@/components/threat/category-grid";
import {ContributionList} from "@/components/threat/contribution-list";
import {ExposureGrid} from "@/components/threat/exposure-grid";
import {FeedStatus} from "@/components/threat/feed-status";
import {ThreatHero} from "@/components/threat/threat-hero";
import {TrendLine} from "@/components/threat/trend-line";
import {THREAT_INDEX_CONFIG} from "@/lib/threat/engine";
import {loadStoriesById,loadThreatDashboard} from "@/lib/threat/live";
import {contributionsByStory} from "@/lib/threat/story-contributions";
import {SCORED_SOURCES} from "@/lib/threat/sources";
import {pageMetadata} from "@/lib/frontier/seo";
import {SpotlightPanel} from "@/components/news/spotlight-panel";
import {AI_EXPOSURE} from "@/lib/news/spotlights";
import {loadSpotlightNews} from "@/lib/news/spotlight-live";
import {JsonLd} from "@/components/frontier/json-ld";
import {sectionGraph} from "@/lib/frontier/structured-data";

export const dynamic="force-dynamic";

export const metadata:Metadata=pageMetadata({title:"Threat index",description:"Daily AI threat index from keyword-tagged news, with every category score traceable to its stories.",path:"/threat"});

export default async function ThreatPage(){
  const {index,history,feeds,exposure,tagger,error}=await loadThreatDashboard();
  const now=new Date();
  const moving=index?contributionsByStory(index.contributions,12):[];
  const [movingRows,spotlight]=await Promise.all([loadStoriesById(moving.map((story)=>story.newsItemId)),loadSpotlightNews(AI_EXPOSURE,now,6)]);
  const config=THREAT_INDEX_CONFIG;
  // Until the daily job has stored a full 30 days, the heading says when the line starts instead.
  const firstScored=history.find((point)=>point.score!==null);
  const firstAt=firstScored?Date.parse(firstScored.asOf):NaN;
  const trendTitle=Number.isFinite(firstAt)&&now.getTime()-firstAt<29.5*864e5
    ?`Threat Index since ${new Date(firstAt).toLocaleDateString("en-US",{month:"short",day:"numeric",timeZone:"America/Chicago"})}`
    :"Threat Index over 30 days";
  return <AppShell active="threat">
    <JsonLd data={sectionGraph("/threat","WebPage")}/>
    <ThreatHero index={index} feeds={feeds} error={error} sourceCount={SCORED_SOURCES.length}/>
    {index&&<section className="page-section"><SectionHeading index="01" eyebrow="Threat categories" title="Where the pressure is coming from"/><CategoryGrid components={index.components}/></section>}
    <section className="page-section"><SectionHeading index="02" eyebrow="Trend" title={trendTitle}/><TrendLine points={history}/></section>
    {index&&<section className="page-section"><SectionHeading index="03" eyebrow="Evidence" title="Stories moving the index" aside={<Link href="/news" className="pill pill-sm hidden sm:inline-flex">All news →</Link>}/><ContributionList stories={moving} rows={movingRows} now={index.asOf?Date.parse(index.asOf):0}/></section>}
    <SpotlightPanel spotlight={AI_EXPOSURE} rows={spotlight.rows} error={spotlight.error} now={now.getTime()}/>
    <section className="page-section"><SectionHeading index="04" eyebrow="Economic exposure" title="Is it showing up in the data?"/><p className="mb-6 max-w-3xl px-1 text-sm leading-6 text-muted">News pressure is a leading signal; official statistics are lagging. These FRED series show whether AI disruption is reaching jobs and markets. TIDE does not attribute their moves to AI.</p><ExposureGrid metrics={exposure}/><p className="meta mt-4 px-1">See <Link href="/ai" className="text-link">AI Capital</Link> and <Link href="/markets" className="text-link">Markets</Link> for the money behind the buildout.</p></section>
    <section className="light-panel mt-14 px-6 py-10 md:mt-[4.5rem] md:px-10 md:py-12"><SectionHeading index="05" eyebrow="Method" title="How the index is built"/>
      <div className="grid gap-8 text-sm leading-6 text-muted md:grid-cols-3">
        <div><p className="eyebrow text-ink">1 · Collect</p><p className="mt-2">Stories are pulled from tech press, arXiv safety research, global aggregators, the Armageddon Clock briefing, the AI Incident Database, CISA, NIST, and company feeds. Each keeps its source, publication time, and the time TIDE first saw it.</p></div>
        <div><p className="eyebrow text-ink">2 · Tag</p><p className="mt-2">{tagger.kind==="claude"?"Claude reads each story once and returns structured tags: relevance, stage, and up to three threat categories with a 0–4 severity. Tags are stored with the model name and prompt version.":"Free keyword rules tag each story with a stage and up to three threat categories. Severity runs 1–3: one matched phrase is Low, two or more is Moderate, and a reported incident or confirmed harm adds a step. Keywords never assign Critical. Tags are stored with the rule version and the phrases that matched."}</p></div>
        <div><p className="eyebrow text-ink">3 · Score</p><p className="mt-2">Each tag contributes severity × stage × source × recency (half-life {config.halfLifeDays} days). Category pressure saturates toward 100. The index is {config.breadthShare} × weighted breadth + {config.peakShare} × the hottest category. No model is involved in this step.</p></div>
      </div>
    </section>
    <section className="page-section"><SectionHeading index="06" eyebrow="Source health" title="Feeds"/><FeedStatus feeds={feeds}/></section>
  </AppShell>;
}
