import type {Metadata} from "next";
import Link from "next/link";
import {AppShell} from "@/components/layout/app-shell";
import {PageHero} from "@/components/layout/page-hero";
import {SectionHeading} from "@/components/ui/section-heading";
import {EconomyTabs} from "@/components/economy/economy-tabs";
import {DealRing,DealSizeBars,KindLegend,LoopBars,TopCustomerBars,KIND_COLOR,type CompanyMarks,type NodeLogos} from "@/components/economy/circular-charts";
import {CompanyMark} from "@/components/brand/company-mark";
import {MoneyLoop} from "@/components/economy/money-loop";
import {EntityImageCredits,entityImage} from "@/components/frontier/entity-avatar";
import {JsonLd} from "@/components/frontier/json-ld";
import {pageMetadata} from "@/lib/frontier/seo";
import {sectionGraph} from "@/lib/frontier/structured-data";
import {bindingDeals,companiesInDeals,dealDate,dealLoops,dealsBySize,totalsByKind,usdShort,type Deal} from "@/lib/economy/circular-deals";
import {ANTHROPIC_COMMITMENTS,CIRCULARITY_WARNINGS,DEALS,DEALS_CHECKED_AT,DEAL_COMPANIES,HUB_COMPANIES,NVIDIA_AS_INVESTOR,NVIDIA_TOP_CUSTOMERS,RING_COMPANIES} from "@/lib/economy/circular-deals-data";

export const metadata:Metadata=pageMetadata({title:"Circular deals",description:"Circular financing in AI: chip makers and clouds invest in AI labs that commit to spend the money back on their chips and cloud. Every deal sourced to the companies' own announcements and SEC filings.",path:"/economy/circular"});

const TH="py-2 pr-4 text-left font-medium text-muted";
const TD="py-3 pr-4 align-top";
const name=new Map(DEAL_COMPANIES.map((company)=>[company.key,company.name]));
const amount=(deal:Deal)=>deal.amountUsd===null?"No figure":`${deal.upTo?"Up to ":""}${usdShort(deal.amountUsd)}`;
const shortDate=(iso:string)=>dealDate(iso);
// Company keys are the tracker's entity slugs: logos where Wikimedia has one, monograms for the rest.
const marks:CompanyMarks=Object.fromEntries(DEAL_COMPANIES.map((company)=>[company.key,<CompanyMark key={company.key} name={company.name} slug={company.key} size="md"/>]));
const nodeLogos:NodeLogos=Object.fromEntries(DEAL_COMPANIES.flatMap((company)=>{const image=entityImage(company.key);return image?.kind==="logo"?[[company.key,{src:image.src,width:image.width,height:image.height}]]:[];}));
const logoSlugs=DEAL_COMPANIES.map((company)=>company.key).filter((key)=>entityImage(key));

export default function CircularDealsPage(){
  const binding=bindingDeals(DEALS);
  const ringKeys=new Set<string>([...RING_COMPANIES,...HUB_COMPANIES.map((hub)=>hub.key)]);
  const ring=binding.filter((deal)=>ringKeys.has(deal.from)&&ringKeys.has(deal.to));
  const loops=dealLoops(binding);
  const sized=dealsBySize(binding);
  const totals=totalsByKind(binding);
  const nonBinding=DEALS.filter((deal)=>!deal.binding);
  const nv=NVIDIA_AS_INVESTOR;
  return <AppShell active="economy">
    <JsonLd data={sectionGraph("/economy/circular","WebPage")}/>
    <EconomyTabs active="circular"/>
    <PageHero tone="blue" deep eyebrow="Economics · Money that comes back" title="Circular deals"
      lede={<p>Chip makers and clouds invest in AI labs, and the labs commit to spend that money back on the same chips and cloud. Sales and valuations rise on both sides, while the risk stays inside a small circle of companies. Every deal below is from the companies&apos; own announcements and SEC filings.</p>}
      stats={[{value:binding.length,label:"Binding deals"},{value:companiesInDeals(binding),label:"Companies in them"},{value:usdShort(nv.equityPurchases.nineMonths2026),label:"Stakes Nvidia bought, 9 mo to Oct 2026"}]}
      note={<>Disclosed figures only, mostly &ldquo;up to&rdquo; amounts paid out over years, not money already spent. Nvidia&apos;s figure is from its <a href={nv.equityPurchases.source.url} target="_blank" rel="noreferrer" className="underline">10-Q, {shortDate(nv.equityPurchases.source.publishedAt)}</a>. Checked {shortDate(DEALS_CHECKED_AT)}.</>}
      visual={<MoneyLoop totals={totals} deals={binding.length}/>}/>

    <section className="page-section">
      <SectionHeading index="01" eyebrow="The money loop" title="Who pays whom"/>
      {/* Always dark, like the header, so the logos and arrows have contrast in both themes. */}
      <div className="glow-panel glow-soft glow-blue glow-deep rounded-panel p-6 md:p-8">
        <KindLegend/>
        <div className="mt-6"><DealRing companies={DEAL_COMPANIES.filter((company)=>ringKeys.has(company.key))} ring={RING_COMPANIES} hubs={HUB_COMPANIES} deals={ring} logos={nodeLogos} marks={marks}/></div>
        <p className="meta mt-4">Blue arrows carry money in: stakes, warrants and guarantees. Orange arrows carry money committed back: chips and cloud. Thicker means larger; dashed arrows have no disclosed figure. The AI labs sit in the middle, the chip makers and clouds on the ring around them. Anthropic&apos;s smaller IPO buyers (Broadcom, Micron, TSMC) are in the table below.</p>
      </div>
    </section>

    <section className="page-section">
      <SectionHeading index="02" eyebrow="Round trips" title="Money in, money back"/>
      <div className="card p-6 md:p-8">
        <p className="mb-6 max-w-3xl text-sm leading-6 text-muted">Each pair where money flows both ways: what one company put in, and what the other committed to spend back with it. Some sides have no dollar figure, because the companies disclosed gigawatts or shares instead.</p>
        <LoopBars loops={loops} companies={DEAL_COMPANIES} marks={marks}/>
      </div>
    </section>

    <section className="page-section">
      <SectionHeading index="03" eyebrow="Scale" title="Every deal with a figure, by size"/>
      <div className="card p-6 md:p-8"><KindLegend/><div className="mt-5"><DealSizeBars deals={sized} companies={DEAL_COMPANIES}/></div></div>
    </section>

    <section className="page-section">
      <SectionHeading index="04" eyebrow="Concentration" title="Nvidia sells to a few buyers"/>
      <div className="grid gap-2 lg:grid-cols-[3fr_2fr]">
        <div className="card p-6 md:p-8">
          <TopCustomerBars quarters={NVIDIA_TOP_CUSTOMERS.quarters}/>
          <p className="meta mt-5">{NVIDIA_TOP_CUSTOMERS.note} Nvidia&apos;s filings also say one AI research and deployment company contributed a meaningful share by buying cloud services from its customers. Sources: Nvidia 10-Qs, {[...new Set(NVIDIA_TOP_CUSTOMERS.quarters.map((q)=>q.source.url))].map((url,i)=><a key={url} href={url} target="_blank" rel="noreferrer" className="underline">{i?", ":""}{NVIDIA_TOP_CUSTOMERS.quarters.find((q)=>q.source.url===url)!.source.publishedAt}</a>)}.</p>
        </div>
        <div className="grid gap-2">
        <div className="card p-6 md:p-8">
          <p className="eyebrow">Nvidia, as investor</p>
          <p className="number mt-4 text-4xl">{usdShort(nv.equityPurchases.nineMonths2026)}</p>
          <p className="mt-2 text-sm leading-6 text-muted">of equity bought in the nine months to Oct 2026, up from {usdShort(nv.equityPurchases.nineMonths2025)} a year earlier. It also guarantees up to {usdShort(nv.guarantees.total)} for others, {usdShort(nv.guarantees.sbEnergy)} of it for OpenAI&apos;s data-center leases.</p>
          <p className="meta mt-4"><a href={nv.equityPurchases.source.url} target="_blank" rel="noreferrer" className="underline">Nvidia 10-Q, {shortDate(nv.equityPurchases.source.publishedAt)}</a></p>
        </div>
        <div className="card p-6 md:p-8">
          <p className="eyebrow">An AI lab&apos;s side</p>
          <p className="number mt-4 text-4xl">{usdShort(ANTHROPIC_COMMITMENTS.commitments)}</p>
          <p className="mt-2 text-sm leading-6 text-muted">Anthropic&apos;s fixed or minimum compute commitments as of Sep 30, 2026, running one to 20 years. Its revenue was {usdShort(ANTHROPIC_COMMITMENTS.revenue9m)} in the first nine months of 2026, and {usdShort(ANTHROPIC_COMMITMENTS.revenue2025)} in all of 2025.</p>
          <p className="meta mt-4"><a href={ANTHROPIC_COMMITMENTS.source.url} target="_blank" rel="noreferrer" className="underline">Anthropic prospectus, {shortDate(ANTHROPIC_COMMITMENTS.source.publishedAt)}</a></p>
        </div>
        </div>
      </div>
    </section>

    <section className="page-section">
      <SectionHeading index="05" eyebrow="Who is warning" title="The concern, on the record"/>
      <ul className="grid gap-2 md:grid-cols-3">{CIRCULARITY_WARNINGS.map((warning)=><li key={warning.who} className="card flex flex-col p-6">
        <p className="eyebrow">{warning.who}</p>
        {warning.quote&&<p className="mt-3 text-lg leading-7">&ldquo;{warning.quote}&rdquo;{warning.quoteBy&&<span className="mt-1 block text-sm text-muted">{warning.quoteBy}</span>}</p>}
        <p className="mt-3 text-sm leading-6 text-muted">{warning.what}</p>
        <p className="meta mt-auto pt-4"><a href={warning.source.url} target="_blank" rel="noreferrer" className="underline">{warning.source.name}, {shortDate(warning.source.publishedAt)}</a></p>
      </li>)}</ul>
    </section>

    <section className="page-section">
      <SectionHeading index="06" eyebrow="The record" title="Every deal, with its sources"/>
      <div className="card p-6 md:p-8"><div className="overflow-x-auto"><table className="w-full text-sm">
        <thead className="border-b hairline"><tr><th className={TH}>Deal</th><th className={`${TH} text-right`}>Amount</th><th className={`${TH} hidden md:table-cell`}>Announced</th><th className={TH}>Status</th><th className={`${TH} hidden lg:table-cell`}>Sources</th></tr></thead>
        <tbody className="divide-y divide-[var(--line)]">{DEALS.map((deal)=><tr key={deal.id} className={deal.binding?undefined:"text-muted"}>
          <td className={TD}><span className="inline-flex items-center gap-2.5 font-medium"><span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{background:KIND_COLOR[deal.kind]}}/>{name.get(deal.from)} → {name.get(deal.to)}</span>
            <span className="mt-1 block text-muted">{deal.what}{deal.horizon?`, ${deal.horizon}`:""}</span>
            {deal.note&&<span className="mt-1 block text-[13px] leading-5 text-muted">{deal.note}</span>}
            <span className="meta mt-1 block md:hidden">{shortDate(deal.announced)}</span>
            <span className="meta mt-1 flex flex-wrap gap-x-3 lg:hidden">{deal.sources.map((source)=><a key={source.url} href={source.url} target="_blank" rel="noreferrer" className="underline">{source.name}</a>)}</span></td>
          <td className={`${TD} number whitespace-nowrap text-right`}>{amount(deal)}</td>
          <td className={`${TD} hidden whitespace-nowrap text-muted md:table-cell`}>{shortDate(deal.announced)}</td>
          <td className={TD}>{deal.binding?deal.status:<span className="text-rust">{deal.status}</span>}</td>
          <td className={`${TD} hidden lg:table-cell`}><span className="flex flex-col gap-1">{deal.sources.map((source)=><a key={source.url} href={source.url} target="_blank" rel="noreferrer" className="meta whitespace-nowrap underline hover:text-ink">{source.name}, {shortDate(source.publishedAt)}</a>)}</span></td>
        </tr>)}</tbody>
      </table></div>
      <p className="mt-4 text-[13px] leading-5 text-muted">{nonBinding.length} non-binding {nonBinding.length===1?"announcement is":"announcements are"} listed in gray and left out of the charts and totals. Amounts are as announced or filed; &ldquo;up to&rdquo; figures pay out only as conditions are met. Left out because they could not be confirmed: Nvidia&apos;s stake in xAI, the reported $300B value of OpenAI&apos;s Oracle contract, the value of OpenAI&apos;s Broadcom chips and of Anthropic&apos;s Google TPUs, and OpenAI&apos;s earlier CoreWeave orders.</p></div>
    </section>

    <EntityImageCredits slugs={logoSlugs}/>

    <aside className="card px-6 py-6 text-sm leading-6 text-muted md:px-10">
      <p>Frontier Drift holds no positions in these companies and has no commercial ties to them. A record of public deals, not financial advice and not a forecast.</p>
      <p className="mt-2">Where AI money reaches power plants and the grid, see <Link href="/energy" className="underline hover:text-ink">Energy</Link>. For AI spending and the companies themselves, see <Link href="/ai" className="underline hover:text-ink">AI capital</Link> and the <Link href="/tracker" className="underline hover:text-ink">Tracker</Link>.</p>
    </aside>
  </AppShell>;
}
