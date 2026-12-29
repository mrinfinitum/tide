import type {Metadata} from "next";
import {WeeklyBriefLink} from "@/components/layout/weekly-brief-link";
import Link from "next/link";
import {EnergyImpact} from "@/components/energy/energy-impact";
import {EnergyPipeline} from "@/components/energy/energy-pipeline";
import {EnergyChain} from "@/components/energy/energy-chain";
import {AppShell} from "@/components/layout/app-shell";
import {PageHero} from "@/components/layout/page-hero";
import {SectionHeading} from "@/components/ui/section-heading";
import {MetricGrid} from "@/components/indicators/metric-grid";
import {NewsDeskLink} from "@/components/news/news-desk-link";
import {PillarBalanceCard} from "@/components/economy/pillar-balance";
import {GridGauge,gridSourceNote} from "@/components/energy/grid-gauge";
import {ElectricityMix} from "@/components/energy/electricity-mix";
import {AllEnergy} from "@/components/energy/all-energy";
import {PowerBills} from "@/components/energy/power-bills";
import {DataCentersAndBills} from "@/components/energy/data-centers-and-bills";
import {AiDemandPanel} from "@/components/energy/ai-demand-panel";
import {DataCenterBuilds} from "@/components/energy/data-center-builds";
import {primaryEnergyView} from "@/lib/energy/primary-energy";
import {mixView} from "@/lib/energy/electricity-mix";
import {loadEnergyHub} from "@/lib/data/dashboard/live-overlays";
import {energyChain} from "@/lib/energy/chain";
import {formatRating,humanityKardashev} from "@/lib/kardashev/scale";
import {gridColumns,pillarAnchor,pillarBalance} from "@/lib/economy/balance";
import {MOVER_WINDOW_DAYS} from "@/lib/economy/movers";
import {aiCapitalProjects,energyInfrastructureProjects} from "@/lib/research/ai-capital-data";
import {interpretAiCapital} from "@/lib/research/ai-capital-insights";
import {BeginnerBrief} from "@/components/guidance/beginner-brief";
import {buildEnergyBrief} from "@/lib/guidance/beginner";
import {pageMetadata} from "@/lib/frontier/seo";
import {JsonLd} from "@/components/frontier/json-ld";
import {sectionGraph} from "@/lib/frontier/structured-data";

export const metadata:Metadata=pageMetadata({title:"Energy",description:"Energy is the power behind AI and future tech. What AI builders spend, what households pay for electricity and whether data centers are raising it, the fuels, the grid and what it is built from, from official public series.",path:"/energy"});

export const dynamic="force-dynamic";

export default async function EnergyPage(){
  const now=new Date();
  const hub=await loadEnergyHub(now);
  const insight=interpretAiCapital(aiCapitalProjects,energyInfrastructureProjects);
  const brief=buildEnergyBrief(insight);
  const pillars=hub.pillars.filter((pillar)=>pillar.metrics.length>0);
  const metrics=pillars.flatMap((pillar)=>pillar.metrics);
  const stale=metrics.filter((metric)=>metric.freshness==="stale").length;
  const balance=pillarBalance(pillars.map((pillar)=>[pillar.group,pillar.metrics] as const));
  const chain=energyChain(pillars);
  const kardashev=humanityKardashev();
  const mix=[mixView("world"),mixView("us")];
  const card=(id:string)=>metrics.find((metric)=>metric.id===id);
  const capex=card("capex-total");
  // AI demand leads the page; the other pillars follow lower down.
  const demand=pillars.find((pillar)=>pillar.group==="AI demand");
  const otherPillars=pillars.filter((pillar)=>pillar!==demand);
  // The data center programs (the chip factory is not one).
  const builds=aiCapitalProjects.filter((project)=>project.id!=="terafab");
  return <AppShell active="energy">
    <JsonLd data={sectionGraph("/energy","WebPage")}/>
    <PageHero tone="blue" eyebrow="Live signals · The power behind AI" title="Energy"
      lede={<p>Energy is the power behind AI and future tech, and where its money ends up. Follow it from what AI builders spend, through the grid and the fuels that feed it, to the electricity bill. Official series only; a series with no stored reading is left out.</p>}
      stats={[{value:capex?.value??"—",label:"AI builders' spending, 12 mo"},{value:builds.length,label:"AI data center programs tracked"},{value:`${mix[0].lowCarbon.toFixed(0)}%`,label:`World power low-carbon, ${mix[0].year}`}]}
      actions={<Link href="/kardashev" className="pill pill-sm !text-inverse-text hover:!text-white">Humanity on the Kardashev scale: Type {formatRating(kardashev.latest.rating)} →</Link>}
      note={stale>0?<span className="!text-[#ff8a9a]">{stale} of {metrics.length} official indicators below {stale===1?"is":"are"} stale and marked.</span>:undefined}
      visual={<GridGauge grid={hub.grid} mix={mix[1]}/>}/>

    <NewsDeskLink href="/news" topic="Energy" label="News desk"/>

    <section id={pillarAnchor("AI demand")} className="page-section scroll-mt-24">
      <SectionHeading index="01" eyebrow="AI demand" title="What AI is pulling from the grid" aside={<Link href="/ai" className="pill pill-sm shrink-0 text-muted hover:text-ink">AI capital →</Link>}/>
      <p className="-mt-2 mb-5 max-w-2xl text-sm leading-6 text-muted">{demand?.lede??"The money pulling on the grid: what the largest AI builders spend on data centers, and the industries those buildings hold."}</p>
      <AiDemandPanel metrics={demand?.metrics??[]}/>
    </section>

    <section id="data-centers" className="page-section scroll-mt-24">
      <SectionHeading index="02" eyebrow="Data centers" title="The AI campuses being built"/>
      <DataCenterBuilds projects={builds}/>
      <p className="meta mt-4 px-1">Spending figures are each company&apos;s own announcements and can overlap across programs. Each card shows when its source was published and last checked.</p>
    </section>

    <section className="page-section"><SectionHeading index="03" eyebrow="Power for data centers" title="The power deals behind AI"/><EnergyPipeline projects={energyInfrastructureProjects}/><p className="meta mt-4 px-1">Commercial terms are shown only when publicly disclosed. Capacity figures can describe portfolios or potential programs and should not be summed as operating generation.</p></section>

    <div className="mt-2"><DataCentersAndBills/></div>

    <ElectricityMix views={mix}/>
    <div className="mt-2"><AllEnergy view={primaryEnergyView()}/></div>

    <EnergyChain links={chain}/>

    <PillarBalanceCard pillars={balance}/>

    <BeginnerBrief brief={brief}/>

    <section aria-labelledby="energy-changed" className="card px-6 py-7 md:px-10 md:py-9">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 id="energy-changed" className="h-section">What changed this week</h2>
        <p className="meta max-w-md">Energy series with a new reading in the last {MOVER_WINDOW_DAYS} days, ranked by how large the latest move is against the series&apos; average move over the past year.</p>
      </div>
      {hub.movers.length>0
        ?<ol className="mt-6 grid gap-2 md:grid-cols-2 xl:grid-cols-3">{hub.movers.map((mover)=><li key={mover.id} className="subcard flex flex-col p-5">
          <p className="text-[15px] leading-6">{mover.sentence}</p>
          <p className="eyebrow mt-auto pt-3">{mover.source} · {mover.observedAt} · {mover.ratio.toFixed(1)}× its usual move</p>
        </li>)}</ol>
        :<p className="mt-5 text-sm text-muted">{hub.error?"Energy series could not be loaded, so nothing is ranked.":"No tracked energy series has a new reading with enough history to rank this week."}</p>}
    </section>

    {pillars.length===0&&<p className="card p-6 text-muted">No energy series have a stored observation right now, so nothing is shown in their place.</p>}
    <div id="full-dashboard" className="scroll-mt-24">
      {otherPillars.map((pillar,index)=><section key={pillar.group} id={pillarAnchor(pillar.group)} className="page-section scroll-mt-24">
        <SectionHeading index={`0${index+4}`} eyebrow="Energy pillar" title={pillar.group}/>
        <p className="-mt-2 mb-5 max-w-2xl text-sm leading-6 text-muted">{pillar.lede}</p>
        <MetricGrid metrics={pillar.metrics} columns={gridColumns(pillar.metrics.length)}/>
      </section>)}
    </div>

    <section id="household-power" className="page-section scroll-mt-24"><PowerBills now={now}/></section>

    <section className="page-section"><SectionHeading index={`0${otherPillars.length+4}`} eyebrow="What this means" title="Economy and crypto"/><EnergyImpact insight={insight}/></section>

    <WeeklyBriefLink topic="AI power deals and data center builds"/>

    <p className="meta px-1 pt-2">{gridSourceNote(hub.grid)}Sources: FRED (Federal Reserve Bank of St. Louis), republishing the Bureau of Labor Statistics, the Energy Information Administration, the Census Bureau, the Federal Reserve and the IMF; company capital spending from SEC filings. Not financial advice.</p>
  </AppShell>;
}
