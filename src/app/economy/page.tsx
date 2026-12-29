import type {Metadata} from "next";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { PageHero } from "@/components/layout/page-hero";
import { MetricGrid } from "@/components/indicators/metric-grid";
import { SectionHeading } from "@/components/ui/section-heading";
import {EconomyTabs} from "@/components/economy/economy-tabs";
import { loadEconomyHub } from "@/lib/data/dashboard/live-overlays";
import {BeginnerBrief} from "@/components/guidance/beginner-brief";
import {buildEconomyBrief} from "@/lib/guidance/beginner";
import {pageMetadata} from "@/lib/frontier/seo";
import {JsonLd} from "@/components/frontier/json-ld";
import {sectionGraph} from "@/lib/frontier/structured-data";
import {MOVER_WINDOW_DAYS} from "@/lib/economy/movers";
import {NewsDeskLink} from "@/components/news/news-desk-link";
import {gridColumns,pillarAnchor,pillarBalance} from "@/lib/economy/balance";
import {EconomyRing,PillarBalanceCard} from "@/components/economy/pillar-balance";
import {ECONOMY_GUIDE} from "@/lib/economy/indicator-guide";
import {LeadMetricPanel} from "@/components/indicators/lead-metric-panel";

export const metadata:Metadata=pageMetadata({title:"Economics",description:"The money behind AI and whether it is reaching the real economy: jobs, prices, rates, money and housing from official sources, and what changed this week.",path:"/economy"});

export const dynamic = "force-dynamic";

export default async function EconomyPage() {
  const now=new Date();
  const hub=await loadEconomyHub(now);
  const brief=buildEconomyBrief(hub.core);
  const core=Object.entries(hub.core);
  const money=hub.stablecoinShare?[...hub.money,hub.stablecoinShare]:hub.money;
  // Pillars after the five core ones, in the spec's order; an empty pillar is left out rather than shown blank.
  // AI in the economy comes first: it is what the page is about. The five core pillars follow, then money and housing.
  const AI_PILLAR="AI in the economy";
  const extra=([["Money and liquidity",money],["Housing",hub.housing]] as const).filter(([,list])=>list.length>0);
  const metrics=[...hub.aiEconomy,...core.flatMap(([,list])=>list),...extra.flatMap(([,list])=>list)];
  const stale=metrics.filter((metric)=>metric.freshness==="stale").length;
  const lead=hub.aiEconomy.length>0?1:0;
  const pillars=pillarBalance([...(lead?[[AI_PILLAR,hub.aiEconomy] as const]:[]),...core,...extra.map(([group,list])=>[group,list] as const)]);
  // The header describes the page; the current reading is the brief's, computed from the indicators below.
  return <AppShell active="economy">
    <JsonLd data={sectionGraph("/economy","WebPage")}/>
    <EconomyTabs active="economy"/>
    <PageHero tone="blue" eyebrow="Live signals · The money behind AI" title="Economics"
      lede={<p>The AI industry and the companies that touch it: where its money comes from, where it goes, and whether it is reaching jobs, prices, rates and housing. Official sources only; rate of change matters more than any single level, and only series with a stored observation are shown.</p>}
      stats={[{value:metrics.length,label:"Indicators"},{value:lead+core.length+extra.length,label:"Pillars"},{value:stale,label:"Stale"}]}
      note={stale>0?<span className="!text-[#ff8a9a]">{stale} {stale===1?"indicator is":"indicators are"} stale and marked below.</span>:undefined}
      visual={<EconomyRing pillars={pillars}/>}/>

    <NewsDeskLink href="/news?topic=economy" topic="Economy" label="Jobs & economy news"/>

    <PillarBalanceCard pillars={pillars}/>

    {/* The current reading first, as on the other desks; what moved this week and the evidence follow. */}
    <BeginnerBrief brief={brief}/>

    <section aria-labelledby="changed" className="card px-6 py-7 md:px-10 md:py-9">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 id="changed" className="h-section">What changed this week</h2>
        <p className="meta max-w-md">Series with a new reading in the last {MOVER_WINDOW_DAYS} days, ranked by how large the latest move is against the series&apos; average move over the past year.</p>
      </div>
      {hub.movers.length>0
        ?<ol className="mt-6 grid gap-2 md:grid-cols-2 xl:grid-cols-3">{hub.movers.map((mover)=><li key={mover.id} className="subcard flex flex-col p-5">
          <p className="t-status text-ink">{mover.ratio.toFixed(1)}× its usual move</p>
          <p className="mt-2 text-[15px] leading-6">{mover.sentence}</p>
          <p className="t-source mt-auto pt-4">{mover.source} · {mover.observedAt}</p>
        </li>)}</ol>
        :<p className="mt-5 text-sm text-muted">{hub.error?"Economic series could not be loaded, so nothing is ranked.":"No tracked series has a new reading with enough history to rank this week."}</p>}
    </section>

    {core.length===0&&<p id="full-dashboard" className="card p-6 text-muted">No economic series have a stored observation right now, so nothing is shown in their place.</p>}
    <div id="full-dashboard" className="scroll-mt-24">
    {lead>0&&<section id={pillarAnchor(AI_PILLAR)} className="page-section scroll-mt-24">
      <SectionHeading index="01" eyebrow="Economic pillar" title={AI_PILLAR} aside={<Link href="/ai" className="pill pill-sm shrink-0 text-muted hover:text-ink">AI capital →</Link>}/>
      <p className="-mt-2 mb-5 max-w-2xl text-sm leading-6 text-muted">What these would show if AI were reaching jobs, output and prices; none of them claims it is.</p>
      <LeadMetricPanel metrics={hub.aiEconomy} guides={ECONOMY_GUIDE} kicker="Where AI would show first" empty=""/>
    </section>}
    {core.map(([group, list], index) => <section key={group} id={pillarAnchor(group)} className="page-section scroll-mt-24"><SectionHeading index={`0${lead + index + 1}`} eyebrow="Economic pillar" title={group}/><MetricGrid guides={ECONOMY_GUIDE} metrics={list} columns={gridColumns(list.length)}/></section>)}
    {extra.map(([group,list],index)=><section key={group} id={pillarAnchor(group)} className="page-section scroll-mt-24">
      <SectionHeading index={`0${lead+core.length+index+1}`} eyebrow="Economic pillar" title={group}
        aside={group==="Money and liquidity"?<Link href="/economy/stablecoins" className="pill pill-sm shrink-0 text-muted hover:text-ink">Stablecoins →</Link>:undefined}/>
      <MetricGrid guides={ECONOMY_GUIDE} metrics={[...list]} columns={gridColumns(list.length)}/>
    </section>)}
    </div>

    <p className="meta px-1 pt-2">Sources: FRED (Federal Reserve Bank of St. Louis) and the agencies it republishes. Not financial advice.</p>
  </AppShell>;
}
