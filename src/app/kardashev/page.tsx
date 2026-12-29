import type {Metadata} from "next";
import Link from "next/link";
import {AppShell} from "@/components/layout/app-shell";
import {PageHero} from "@/components/layout/page-hero";
import {SectionHeading} from "@/components/ui/section-heading";
import {KardashevDial} from "@/components/kardashev/kardashev-dial";
import {RatingHistory} from "@/components/kardashev/rating-history";
import {formatRating,formatWatts,humanityKardashev,TYPE_WATTS} from "@/lib/kardashev/scale";
import {pageMetadata} from "@/lib/frontier/seo";
import {JsonLd} from "@/components/frontier/json-ld";
import {sectionGraph} from "@/lib/frontier/structured-data";

export const metadata:Metadata=pageMetadata({title:"Kardashev scale",description:"Where humanity stands on the Kardashev scale, calculated with Carl Sagan's formula from world energy use, and what reaching Type I would take.",path:"/kardashev"});

// Static: the rating comes from a stored, dated copy of the world energy series, so the page changes only when the
// series does (see lib/kardashev/world-energy.ts).
export default function KardashevPage(){
  const k=humanityKardashev();
  const growthPct=k.decadeGrowth===null?null:(k.decadeGrowth*100).toFixed(2);
  const TYPES=[
    {type:"Type I",scope:"Planetary",watts:TYPE_WATTS.I,text:"Uses power on the scale of a whole planet's energy resources. On Sagan's formula, 10¹⁶ watts."},
    {type:"Type II",scope:"Stellar",watts:TYPE_WATTS.II,text:"Uses power on the scale of its star's output. The Sun puts out about 3.8 × 10²⁶ watts; Sagan's formula sets Type II at 10²⁶."},
    {type:"Type III",scope:"Galactic",watts:TYPE_WATTS.III,text:"Uses power on the scale of a galaxy. On Sagan's formula, 10³⁶ watts."},
  ];
  return <AppShell active="energy">
    <JsonLd data={sectionGraph("/kardashev","WebPage")}/>
    <PageHero collage="kardashev" tone="blue" eyebrow="Energy · Civilisation scale" title="Kardashev scale"
      lede={<p>The Kardashev scale rates a civilization by how much power it uses. Humanity is not yet Type I. Its rating here is calculated with Carl Sagan&apos;s formula from measured world energy use, and it moves only when that energy use does.</p>}
      stats={[{value:formatRating(k.latest.rating),label:`Humanity, ${k.latest.year}`},{value:`${Math.round(k.timesToTypeI)}×`,label:"Power needed for Type I"},{value:k.yearsToTypeI===null?"—":`~${Math.round(k.yearsToTypeI)}`,label:"Years at recent growth"}]}
      visual={<KardashevDial rating={k.latest.rating} year={k.latest.year}/>}/>

    <section className="page-section">
      <SectionHeading index="01" eyebrow="The calculation" title="How the rating is worked out"/>
      <div className="grid gap-2 lg:grid-cols-3">
        <article className="card p-6 md:p-7">
          <p className="eyebrow">Energy used</p>
          <p className="number mt-3 text-[2rem] leading-9">{Math.round(k.latest.twh).toLocaleString("en-US")} TWh</p>
          <p className="mt-3 text-[14px] leading-6 text-muted">The world&apos;s primary energy use in {k.latest.year}: every fuel, power plant and renewable source, before losses.</p>
        </article>
        <article className="card p-6 md:p-7">
          <p className="eyebrow">Average power</p>
          <p className="number mt-3 text-[2rem] leading-9">{formatWatts(k.latest.watts)}</p>
          <p className="mt-3 text-[14px] leading-6 text-muted">That energy spread over the year&apos;s 8,766 hours: the power humanity draws on average, about {(k.latest.watts/1e12).toFixed(1)} terawatts.</p>
        </article>
        <article className="card p-6 md:p-7">
          <p className="eyebrow">Sagan&apos;s formula</p>
          <p className="number mt-3 text-[2rem] leading-9">Type {formatRating(k.latest.rating)}</p>
          <p className="mono mt-3 text-[13px] leading-6 text-muted">K = (log₁₀ P − 6) ÷ 10</p>
          <p className="mt-1 text-[14px] leading-6 text-muted">P is power in watts. Each whole type is ten billion times the power of the one before, so the scale is logarithmic.</p>
        </article>
      </div>
    </section>

    <section className="page-section">
      <SectionHeading index="02" eyebrow="History" title="Humanity's rating since 1800"/>
      <div className="card p-6 md:p-8">
        <RatingHistory points={k.history}/>
        <p className="meta mt-4">Every year from 1965; 1800, 1850, 1900 and 1950 before that. Dips are real: 1980–83 after the oil shocks, 2009 after the financial crisis, 2020 in the pandemic.</p>
      </div>
    </section>

    <section className="page-section">
      <SectionHeading index="03" eyebrow="The road to Type I" title="What Type I would take"/>
      <div className="grid gap-2 lg:grid-cols-2">
        <article className="card p-6 md:p-8">
          <p className="text-[17px] leading-7">Type I needs {formatWatts(TYPE_WATTS.I)}, about <span className="number">{Math.round(k.timesToTypeI)}</span> times what humanity uses now.</p>
          {k.yearsToTypeI!==null&&k.decadeAgo&&<p className="mt-4 text-[15px] leading-7 text-muted">World energy use grew an average of {growthPct}% a year from {k.decadeAgo.year} to {k.latest.year}. At that pace, Type I is about {Math.round(k.yearsToTypeI)} years away. This is arithmetic, not a forecast: it assumes the last decade&apos;s growth never changes.</p>}
          {k.decadeAgo&&<p className="mt-4 text-[15px] leading-7 text-muted">Over that decade the rating rose from {formatRating(k.decadeAgo.rating)} to {formatRating(k.latest.rating)}.</p>}
        </article>
        <article className="card p-6 md:p-8">
          <p className="eyebrow">Why it matters here</p>
          <p className="mt-3 text-[15px] leading-7">Energy is the power behind AI and future tech. Data centers, chip fabs, robots and electric transport all draw on the same supply, so faster growth in AI means faster growth in energy demand. Cheaper, more abundant power is what moves this number.</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/energy" className="pill pill-sm text-muted hover:text-ink">Energy page →</Link>
            <Link href="/tracker/kardashev-scale" className="pill pill-sm text-muted hover:text-ink">Kardashev on the Tracker →</Link>
          </div>
        </article>
      </div>
    </section>

    <section className="page-section">
      <SectionHeading index="04" eyebrow="The scale" title="The three types"/>
      <ol className="grid gap-2 md:grid-cols-3">{TYPES.map((t)=><li key={t.type} className="card p-6 md:p-7">
        <p className="eyebrow">{t.scope}</p>
        <p className="mt-2 text-xl">{t.type}</p>
        <p className="number mt-2 text-[15px] text-muted">{formatWatts(t.watts)}</p>
        <p className="mt-3 text-[14px] leading-6 text-muted">{t.text}</p>
      </li>)}</ol>
      <p className="meta mt-4 px-1">Proposed by the Soviet astronomer Nikolai Kardashev in 1964 as three discrete types. Carl Sagan made it continuous in 1973 with the formula above, which is what lets humanity have a decimal rating.</p>
    </section>

    <aside className="card p-6 text-[13px] leading-6 text-muted md:p-7">
      <p className="eyebrow">Source</p>
      <p className="mt-2"><a href={k.source.url} target="_blank" rel="noreferrer" className="underline hover:text-ink">{k.source.title}</a>. {k.source.citation}. Licensed {k.source.license}.</p>
      <p className="mt-1">Edition published {k.source.publishedAt}; retrieved {k.source.retrievedAt}; next edition expected {k.source.nextUpdate}. {k.source.note}</p>
    </aside>
  </AppShell>;
}
