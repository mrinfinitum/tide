import {pageMetadata} from "@/lib/frontier/seo";
import {JsonLd} from "@/components/frontier/json-ld";
import {sectionGraph} from "@/lib/frontier/structured-data";
import type {Metadata} from "next";
import Link from "next/link";
import {AppShell} from "@/components/layout/app-shell";
import {PageHero} from "@/components/layout/page-hero";
import {SectionHeading} from "@/components/ui/section-heading";
import {BeginnerBrief} from "@/components/guidance/beginner-brief";
import {EconomyTabs} from "@/components/economy/economy-tabs";
import {ShareBar,SupplyChart} from "@/components/economy/stablecoin-charts";
import {CHAIN_ONLY_COINS,NOT_COVERED,STABLECOIN_CHAINS,STABLECOIN_COINS,STABLECOIN_SOURCE} from "@/lib/data/providers/stablecoins";
import {FEDERAL_REGISTER_SOURCE,agencyLabel,ruleStage} from "@/lib/data/providers/federal-register";
import {loadStablecoinPage} from "@/lib/stablecoins/live";
import {buildStablecoinBrief} from "@/lib/stablecoins/brief";
import {CHAIN_ONLY_KEYS,PEG_BAND,signedPercent,usdCompact} from "@/lib/stablecoins/view";
import {ATTESTATIONS,ATTESTATIONS_LEFT_OUT,RULES_ELSEWHERE} from "@/lib/stablecoins/reference";
import {byDay} from "@/lib/frontier/entity-news";
import {splitHeadline} from "@/lib/headline";
import {StoryLink} from "@/components/news/story-link";

export const metadata:Metadata=pageMetadata({title:"Stablecoins",description:"Stablecoin supply by coin and chain, peg watch, issuers' attestation pages, the rules being written for them, and the news, from public sources.",path:"/economy/stablecoins"});
export const dynamic="force-dynamic";

const dayLabel=(date:string)=>new Date(`${date.slice(0,10)}T00:00:00Z`).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});
const list=(items:readonly string[])=>items.length<2?items.join(""):`${items.slice(0,-1).join(", ")} and ${items.at(-1)}`;
const TH="py-2 pr-4 text-left font-medium text-muted";
const TD="py-3 pr-4 align-top";

export default async function StablecoinsPage(){
  const now=new Date();
  const today=now.toISOString().slice(0,10);
  const {view,viewError,rules,rulesError,news,agents}=await loadStablecoinPage(now);
  const brief=buildStablecoinBrief(view);
  const change=(days:7|30|365)=>view.changes.find((c)=>c.days===days)!;
  const coinKeys=STABLECOIN_COINS.map((coin)=>coin.key);
  const chainOnly=CHAIN_ONLY_COINS.map((coin)=>coin.key==="USDE"?"USDe":coin.key);
  const staleSeries=view.coins.filter((coin)=>coin.price?.stale).length+(view.stale?1:0);
  const shares=view.coins.flatMap((coin)=>coin.share===null?[]:[{key:coin.key,share:coin.share}]);
  const days=byDay(news.stories.slice(0,40));
  const fmtCoin=(key:string)=>key==="USDE"?"USDe":key;

  return <AppShell active="economy">
    <JsonLd data={sectionGraph("/economy/stablecoins","WebPage")}/>
    <EconomyTabs active="stablecoins"/>
    <PageHero tone="teal" eyebrow="Live signals · Where money meets software agents" title="Stablecoins"
      lede={<p>Dollar tokens that software agents and payment networks use to move money. Their supply, whether they hold their peg, who attests to the reserves, and the rules being written for them. No prices are forecast here.</p>}
      stats={[{value:view.total?usdCompact(view.total.value):"—",label:`${coinKeys.join(" + ")} supply`},{value:signedPercent(change(30).percent),label:"30 days"},{value:signedPercent(change(365).percent),label:"1 year"}]}
      note={view.total&&view.stale?<span className="!text-[#ff8a9a]">Stale: the newest supply figure is from {view.total.date}, more than two days old.</span>
        :view.total?<>{STABLECOIN_SOURCE.name} · {view.total.date} · 7 days {signedPercent(change(7).percent)} · {coinKeys.length} coins in full, {chainOnly.length} on Ethereum only · {staleSeries} stale</>:viewError??"No stablecoin supply is stored yet."}
      visual={<div className="hero-inset"><p className="eyebrow !text-inverse-muted">Supply, last 12 months</p><div className="mt-4"><SupplyChart points={view.history}/></div></div>}/>

    <BeginnerBrief brief={brief}/>

    <section aria-labelledby="coverage" className="card px-6 py-6 md:px-10">
      <h2 id="coverage" className="eyebrow text-ink">What this page covers</h2>
      <p className="mt-3 max-w-4xl text-sm leading-6 text-muted">Supply and daily prices for {list(coinKeys)} in full, from the free {STABLECOIN_SOURCE.name} data. By chain: {list(["USDT","USDC"])} on {list(STABLECOIN_CHAINS.map((c)=>c.name))}, and {list(chainOnly)} on Ethereum only.
        Not covered: {NOT_COVERED.coins.join(", ")} or other coins, and {NOT_COVERED.chains.join(", ")} or other chains, so totals here are smaller than the whole market. Supply is counted in tokens, each meant to be worth one dollar.</p>
    </section>

    <section id="full-dashboard" className="page-section">
      <SectionHeading index="01" eyebrow="Supply" title="Supply by coin"/>
      {view.coins.some((coin)=>coin.supply!==null)?<div className="card p-6 md:p-8">
        <ShareBar items={shares} label="Share of covered supply"/>
        <div className="mt-6 overflow-x-auto"><table className="w-full text-sm">
          <thead className="border-b hairline"><tr><th className={TH}>Coin</th><th className={`${TH} hidden sm:table-cell`}>Issuer</th><th className={`${TH} text-right`}>Supply</th><th className={`${TH} text-right`}>Share</th><th className={`${TH} text-right`}>Price</th></tr></thead>
          <tbody className="divide-y divide-[var(--line)]">{view.coins.map((coin)=><tr key={coin.key}>
            <td className={TD}><span className="font-medium">{coin.key}</span> <span className="hidden text-muted sm:inline">{coin.name}</span></td>
            <td className={`${TD} hidden text-muted sm:table-cell`}>{coin.issuer}</td>
            <td className={`${TD} number text-right`}>{coin.supply===null?"—":usdCompact(coin.supply)}</td>
            <td className={`${TD} number text-right`}>{coin.share===null?"—":`${coin.share.toFixed(1)}%`}</td>
            <td className={`${TD} number text-right ${coin.offPeg?"text-rust":""}`}>{coin.price?`$${coin.price.value.toFixed(4)}`:"—"}{coin.price?.stale&&<span className="eyebrow ml-2 !text-rust">stale</span>}</td>
          </tr>)}</tbody>
        </table></div>
        <p className="eyebrow mt-4">{STABLECOIN_SOURCE.name} · supply {view.total?.date??"—"} · prices {view.peg.priceDate??"—"}</p>
      </div>:<p className="card p-6 text-sm text-muted">{viewError?"Supply could not be loaded right now.":"No supply has been stored yet; nothing is shown in its place."}</p>}
    </section>

    <section className="page-section">
      <SectionHeading index="02" eyebrow="Where they live" title="By chain"/>
      {view.chains.length>0?<div className="card p-6 md:p-8"><div className="overflow-x-auto"><table className="w-full text-sm">
        <thead className="border-b hairline"><tr><th className={TH}>Chain</th><th className={`${TH} text-right`}>Covered supply</th><th className={TH}>Coins</th></tr></thead>
        <tbody className="divide-y divide-[var(--line)]">
          {view.chains.map((chain)=><tr key={chain.key}><td className={`${TD} font-medium`}>{chain.name}</td><td className={`${TD} number text-right`}>{usdCompact(chain.total)}</td>
            <td className={`${TD} text-muted`}>{chain.holdings.map((h)=>`${fmtCoin(h.coin)} ${usdCompact(h.supply)}${CHAIN_ONLY_KEYS.has(h.coin)?"*":""}`).join(" · ")}</td></tr>)}
          {view.otherChains&&<tr><td className={`${TD} text-muted`}>Other chains</td><td className={`${TD} number text-right text-muted`}>{usdCompact(view.otherChains.value)}</td><td className={`${TD} text-muted`}>USDT and USDC on chains the source does not split out, such as {list([...NOT_COVERED.chains])}</td></tr>}
        </tbody>
      </table></div>
      <p className="mt-4 text-[13px] leading-5 text-muted">* {list(chainOnly)} are counted on Ethereum only and are not part of the supply total above. DAI is not split by chain in this data.</p>
      <p className="eyebrow mt-3">{STABLECOIN_SOURCE.name} · {view.chains[0]?.date}</p></div>
      :<p className="card p-6 text-sm text-muted">No chain figures are stored yet.</p>}
    </section>

    <section className="page-section">
      <SectionHeading index="03" eyebrow="Peg watch" title={view.peg.off.length?`${view.peg.off.length} ${view.peg.off.length===1?"coin":"coins"} off the peg`:"Peg watch"}/>
      <div className={`card p-6 md:p-8 ${view.peg.off.length?"ring-1 ring-[var(--rust)]":""}`}>
        {view.peg.checked===0?<p className="text-sm text-muted">No current price is stored, so the peg is not checked.</p>
          :view.peg.off.length?<ul className="space-y-2">{view.peg.off.map((coin)=><li key={coin.key} className="text-[15px]"><span className="text-rust">{coin.key} at ${coin.price!.value.toFixed(4)}</span> <span className="text-muted">on {coin.price!.date}, {STABLECOIN_SOURCE.name}</span></li>)}</ul>
          :<p className="text-[15px]">All {view.peg.checked} tracked coins within {Math.round(PEG_BAND*100)}¢ of $1 at the latest daily price ({view.peg.priceDate}).</p>}
        <p className="mt-4 text-[13px] leading-5 text-muted">One reference price a day, not a live feed. A move outside $0.99–$1.01 that lasts may become a candidate record, through the same verification as any other record; nothing is filed automatically.</p>
      </div>
    </section>

    <section className="page-section">
      <SectionHeading index="04" eyebrow="Reserves" title="Reserves and attestations"/>
      <div className="card p-6 md:p-8"><div className="overflow-x-auto"><table className="w-full text-sm">
        <thead className="border-b hairline"><tr><th className={TH}>Coin</th><th className={TH}>Issuer, as the page names it</th><th className={`${TH} hidden md:table-cell`}>What it publishes</th><th className={TH}>Newest shown</th><th className={`${TH} hidden md:table-cell`}>Checked</th></tr></thead>
        <tbody className="divide-y divide-[var(--line)]">{ATTESTATIONS.map((row)=><tr key={row.coin}>
          <td className={`${TD} font-medium`}><a href={row.url} target="_blank" rel="noreferrer" className="hover:underline">{row.coin}</a></td>
          <td className={`${TD} text-muted`}>{row.issuer}<span className="meta mt-1 block md:hidden">{row.reports} · {row.frequency}</span></td>
          <td className={`${TD} hidden text-muted md:table-cell`}>{row.reports} · {row.frequency}</td>
          <td className={TD}>{row.latest??<span className="text-muted">{row.note??"See the issuer's page"}</span>}<span className="meta mt-1 block md:hidden">Checked {row.checkedOn}</span></td>
          <td className={`${TD} hidden mono text-[11px] text-muted md:table-cell`} title={row.sha256?`SHA-256 of the page as retrieved: ${row.sha256}`:row.note}>{row.checkedOn}{row.sha256&&<> · {row.sha256.slice(0,10)}…</>}</td>
        </tr>)}</tbody>
      </table></div>
      <p className="mt-4 text-[13px] leading-5 text-muted">Links to each issuer&apos;s own page, checked by hand weekly; the hash is of the page as we retrieved it. {ATTESTATIONS_LEFT_OUT.map((row)=>`${row.coin} is left out: ${row.reason}`).join(" ")} Not a rating or ranking of issuers.</p></div>
    </section>

    <section className="page-section">
      <SectionHeading index="05" eyebrow="Rules and regulators" title="The rules being written"/>
      <div className="card p-6 md:p-8">
        <h3 className="text-[15px] font-medium">United States: GENIUS Act rules in the Federal Register</h3>
        {rulesError?<p className="mt-3 text-sm text-muted">{rulesError}</p>:rules.length===0?<p className="mt-3 text-sm text-muted">No rules are stored yet.</p>
          :<div className="mt-4 overflow-x-auto"><table className="w-full text-sm">
            <thead className="border-b hairline"><tr><th className={TH}>Rule</th><th className={`${TH} hidden md:table-cell`}>Agency</th><th className={TH}>Stage</th><th className={`${TH} hidden sm:table-cell`}>Published</th></tr></thead>
            <tbody className="divide-y divide-[var(--line)]">{rules.slice(0,12).map((rule)=>{const stage=ruleStage(rule,today);return <tr key={rule.documentNumber}>
              <td className={TD}><a href={rule.htmlUrl} target="_blank" rel="noreferrer" className="hover:underline">{rule.title}</a><span className="meta mt-1 block md:hidden">{agencyLabel(rule.agencies)}</span></td>
              <td className={`${TD} hidden text-muted md:table-cell`}>{agencyLabel(rule.agencies)}</td>
              <td className={TD}><span className={`tag ${stage==="In force"?"!text-ink":""}`}>{stage}</span>{stage==="Final"&&rule.effectiveOn&&<span className="meta mt-1 block">Effective {dayLabel(rule.effectiveOn)}</span>}<span className="meta mt-1 block sm:hidden">Published {dayLabel(rule.publicationDate)}</span></td>
              <td className={`${TD} hidden whitespace-nowrap text-muted sm:table-cell`}>{dayLabel(rule.publicationDate)}</td>
            </tr>;})}</tbody>
          </table></div>}
        {rules[0]&&<p className="eyebrow mt-3">{FEDERAL_REGISTER_SOURCE.name} API · retrieved {rules[0].retrievedAt.slice(0,16).replace("T"," ")} UTC</p>}
        <h3 className="mt-10 text-[15px] font-medium">The law and other jurisdictions</h3>
        <div className="mt-4 overflow-x-auto"><table className="w-full text-sm">
          <thead className="border-b hairline"><tr><th className={`${TH} hidden md:table-cell`}>Where</th><th className={TH}>Rule</th><th className={TH}>Stage</th><th className={TH}>Date</th></tr></thead>
          <tbody className="divide-y divide-[var(--line)]">{RULES_ELSEWHERE.map((row)=><tr key={row.url}>
            <td className={`${TD} hidden font-medium md:table-cell`}>{row.jurisdiction}</td>
            <td className={TD}><span className="eyebrow mb-1 block md:hidden">{row.jurisdiction}</span><a href={row.url} target="_blank" rel="noreferrer" className="hover:underline">{row.rule}</a><span className="meta mt-1 block">{row.agency}</span></td>
            <td className={TD}><span className="tag">{row.stage}</span></td>
            <td className={`${TD} text-muted`}>{row.date}<span className="meta mt-1 block" title={row.sha256?`SHA-256 of the page as retrieved: ${row.sha256}`:row.note}>Checked {row.checkedOn}{row.sha256?` · ${row.sha256.slice(0,10)}…`:""}</span></td>
          </tr>)}</tbody>
        </table></div>
      </div>
    </section>

    <section className="page-section">
      <SectionHeading index="06" eyebrow="Agents and payments" title="Money meets software agents"/>
      {agents.length===0?<p className="card p-6 text-sm text-muted">No stored headline in the last 90 days is about stablecoins in agent payments or payment networks.</p>
        :<ul className="card divide-y divide-[var(--line)] px-6 md:px-8">{agents.map((story)=>{const {headline,publisher}=splitHeadline(story.title,story.sourceName);return <li key={story.id} className="py-4">
          <StoryLink id={story.id} className="text-[15px] leading-6 hover:underline">{headline}</StoryLink>
          <p className="meta mt-1">{publisher??story.sourceName} · {dayLabel(story.publishedAt)}</p>
        </li>;})}</ul>}
      <p className="meta mt-3 px-1">Headlines naming stablecoins or Coinbase, filtered for x402, AI agents, Stripe and Bridge, Visa, Mastercard, PayPal and payments.</p>
    </section>

    <section className="page-section">
      <SectionHeading eyebrow="News" title="Stablecoin news" aside={<Link href="/tracker/stablecoins" className="pill pill-sm shrink-0 text-muted hover:text-ink">Tracker page →</Link>}/>
      {news.error?<p className="card p-6 text-sm text-muted">News could not be loaded right now.</p>
        :days.length===0?<p className="card p-6 text-sm text-muted">No stored headline names stablecoins in the last 90 days.</p>
        :<div className="card px-6 py-2 md:px-8">{days.slice(0,7).map(({day,stories})=><div key={day} className="border-b hairline py-4 last:border-0">
          <p className="eyebrow">{dayLabel(day)}</p>
          <ul className="mt-2 space-y-2">{stories.map((story)=>{const {headline,publisher}=splitHeadline(story.title,story.sourceName);return <li key={story.id} className="text-[15px] leading-6"><StoryLink id={story.id} className="hover:underline">{headline}</StoryLink> <span className="meta">{publisher??story.sourceName}</span></li>;})}</ul>
        </div>)}</div>}
      {news.feeds.stale&&<p className="meta mt-3 text-rust">Stale: the news feeds have missed a scheduled run.</p>}
    </section>

    <aside className="card px-6 py-6 text-sm leading-6 text-muted md:px-10">
      <p>Frontier Drift holds no stablecoins and has no commercial ties to any issuer. Not financial advice; no forecasts of prices.</p>
      <p className="mt-2">Sources: {STABLECOIN_SOURCE.credit} (supply and prices), the {FEDERAL_REGISTER_SOURCE.name} (US rules), issuers&apos; and regulators&apos; own pages (linked), and FRED for the money-supply comparison on the <Link href="/economy" className="underline hover:text-ink">Economy</Link> page.</p>
    </aside>
  </AppShell>;
}
