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
import {loadNewsDeskData} from "@/lib/threat/live";
import {economyHeadlines} from "@/lib/economy/headlines";
import {MOVER_WINDOW_DAYS} from "@/lib/economy/movers";
import {splitHeadline} from "@/lib/headline";
import {gridColumns,pillarAnchor,pillarBalance} from "@/lib/economy/balance";
import {EconomyRing,PillarBalanceCard} from "@/components/economy/pillar-balance";
import {ECONOMY_GUIDE} from "@/lib/economy/indicator-guide";

export const metadata:Metadata=pageMetadata({title:"Economy",description:"Jobs, prices, rates, money and housing from official sources, and what changed this week, to see whether AI is reaching the real economy.",path:"/economy"});

export const dynamic = "force-dynamic";

const shortDate=(iso:string)=>new Date(iso).toLocaleDateString("en-GB",{day:"numeric",month:"short",timeZone:"UTC"});

export default async function EconomyPage() {
  const now=new Date();
  const [hub,desk]=await Promise.all([loadEconomyHub(now),loadNewsDeskData(now,{relevantOnly:true})]);
  const brief=buildEconomyBrief(hub.core);
  const core=Object.entries(hub.core);
  const money=hub.stablecoinShare?[...hub.money,hub.stablecoinShare]:hub.money;
  // Pillars after the five core ones, in the spec's order; an empty pillar is left out rather than shown blank.
  const extra=([["AI in the economy",hub.aiEconomy,"What these would show if AI were reaching jobs, output and prices; none of them claims it is."],["Money and liquidity",money,null],["Housing",hub.housing,null]] as const).filter(([,list])=>list.length>0);
  const metrics=[...core.flatMap(([,list])=>list),...extra.flatMap(([,list])=>list)];
  const stale=metrics.filter((metric)=>metric.freshness==="stale").length;
  const headlines=economyHeadlines(desk.rows);
  const pillars=pillarBalance([...core,...extra.map(([group,list])=>[group,list] as const)]);
  // The header describes the page; the current reading is the brief's, computed from the indicators below.
  return <AppShell active="economy">
    <JsonLd data={sectionGraph("/economy","WebPage")}/>
    <EconomyTabs active="economy"/>
    <PageHero tone="blue" eyebrow="Live signals · Macro conditions" title="Economy"
      lede={<p>Jobs, prices, rates, money and housing from official sources, to see whether AI is reaching the real economy. Rate of change matters more than any single level. Only series with a stored observation are shown.</p>}
      stats={[{value:metrics.length,label:"Indicators"},{value:core.length+extra.length,label:"Pillars"},{value:stale,label:"Stale"}]}
      note={stale>0?<span className="!text-[#ff8a9a]">{stale} {stale===1?"indicator is":"indicators are"} stale and marked below.</span>:undefined}
      visual={<EconomyRing pillars={pillars}/>}/>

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
          <p className="text-[15px] leading-6">{mover.sentence}</p>
          <p className="eyebrow mt-auto pt-3">{mover.source} · {mover.observedAt} · {mover.ratio.toFixed(1)}× its usual move</p>
        </li>)}</ol>
        :<p className="mt-5 text-sm text-muted">{hub.error?"Economic series could not be loaded, so nothing is ranked.":"No tracked series has a new reading with enough history to rank this week."}</p>}
    </section>

    {core.length===0&&<p id="full-dashboard" className="card p-6 text-muted">No economic series have a stored observation right now, so nothing is shown in their place.</p>}
    <div id="full-dashboard" className="scroll-mt-24">
    {core.map(([group, list], index) => <section key={group} id={pillarAnchor(group)} className="page-section scroll-mt-24"><SectionHeading index={`0${index + 1}`} eyebrow="Economic pillar" title={group}/><MetricGrid guides={ECONOMY_GUIDE} metrics={list} columns={gridColumns(list.length)}/></section>)}
    {extra.map(([group,list,lede],index)=><section key={group} id={pillarAnchor(group)} className="page-section scroll-mt-24">
      <SectionHeading index={`0${core.length+index+1}`} eyebrow="Economic pillar" title={group}
        aside={group==="Money and liquidity"?<Link href="/economy/stablecoins" className="pill pill-sm shrink-0 text-muted hover:text-ink">Stablecoins →</Link>:undefined}/>
      {lede&&<p className="-mt-2 mb-5 max-w-2xl text-sm leading-6 text-muted">{lede}</p>}
      <MetricGrid guides={ECONOMY_GUIDE} metrics={[...list]} columns={gridColumns(list.length)}/>
    </section>)}
    </div>

    <section aria-labelledby="economy-news" className="page-section">
      <SectionHeading eyebrow="From the news desk" title="Economy headlines" aside={<Link href="/news?view=threats" className="pill pill-sm shrink-0 text-muted hover:text-ink">News desk →</Link>}/>
      {desk.error?<p className="card p-6 text-sm text-muted">News could not be loaded right now.</p>
        :headlines.length===0?<p className="card p-6 text-sm text-muted">No story in the last week was tagged &ldquo;Jobs &amp; economic disruption&rdquo;.</p>
        :<ul className="card divide-y divide-[var(--line)] px-6 md:px-8">{headlines.map((row)=>{const {headline,publisher}=splitHeadline(row.title,row.sourceName);return <li key={row.id} className="py-4">
          <a href={row.url} target="_blank" rel="noreferrer" className="text-[15px] leading-6 hover:underline">{headline}</a>
          <p className="meta mt-1">{publisher??row.sourceName} · {shortDate(row.publishedAt)} · <Link href={`/news/${row.id}`} className="hover:text-ink">How it was tagged</Link></p>
        </li>;})}</ul>}
      {desk.feeds.stale&&<p className="meta mt-3 text-rust">Stale: the news feeds have missed a scheduled run.</p>}
    </section>
    <p className="meta px-1 pt-2">Sources: FRED (Federal Reserve Bank of St. Louis) and the agencies it republishes. Not financial advice.</p>
  </AppShell>;
}
