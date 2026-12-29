import {Fragment} from "react";
import {WeeklyBriefLink} from "@/components/layout/weekly-brief-link";
import type {Metadata} from "next";
import Link from "next/link";
import {RecordRow} from "@/components/frontier/record-row";
import {AppShell} from "@/components/layout/app-shell";
import {PageHero} from "@/components/layout/page-hero";
import {taxonomyLabel} from "@/lib/frontier/presentation";
import {HARM_DIMENSIONS,HARM_WEIGHT,countTags,evidenceTotals,groupByYear,harmGrid,tierBreakdown,timelineViews} from "@/lib/frontier/records-insights";
import {HARM_FILL,HARM_WORD} from "@/components/frontier/harm-strip";
import {RecordTimeline} from "@/components/frontier/record-timeline";
import {ScrollToHash} from "@/components/frontier/scroll-to-hash";
import {filterDefinition,filterLabel,recordsQuery} from "@/lib/frontier/filters";
import {FILTER_KEYS,RECORD_TIMELINE_SPLIT,RECORD_YEARS,facet,filterRecords,latestRecords,parseRecordFilters} from "@/lib/frontier/records";
import {pageMetadata} from "@/lib/frontier/seo";
import {JsonLd} from "@/components/frontier/json-ld";
import {sectionGraph} from "@/lib/frontier/structured-data";
import {CardMotion,SHUFFLE} from "@/components/ui/card-shuffle";

export const metadata:Metadata=pageMetadata({title:"Records",description:"Filterable index of verified AI incidents, each citing its sources with retrieval times and hashes, by severity tier, domain, failure mode and system class.",path:"/records"});

const FACET_TITLES:Record<(typeof FILTER_KEYS)[number],string>={status:"Status",era:"Era",tier:"Severity tier",mode:"Failure mode",domain:"Domain",class:"System class"};

// Only verified incidents are listed here (2045 scenarios live on the forecast page), so status and era have one
// value each and are not offered. Tier and domain show as pills; the longer facets sit behind "More filters".
const PRIMARY=["tier","domain"] as const;
const SECONDARY=["mode","class"] as const;

function FacetRow({facetKey,all,filters}:{facetKey:(typeof FILTER_KEYS)[number];all:ReturnType<typeof latestRecords>;filters:ReturnType<typeof parseRecordFilters>}){
  return <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:gap-4">
    <p className="eyebrow shrink-0 sm:w-28">{FACET_TITLES[facetKey]}</p>
    <ul className="flex flex-wrap gap-1.5">{facet(all,facetKey).map(({value,count})=>{
      const on=filters[facetKey]===value;
      return <li key={value}><Link scroll={false} transitionTypes={[SHUFFLE]} href={recordsQuery(filters,{[facetKey]:on?null:value})} aria-current={on?"true":undefined} className={`pill pill-sm ${on?"pill-active":"text-muted hover:text-ink"}`}>{filterLabel(facetKey,value)} <span className="mono text-[11px] opacity-70">{count}</span></Link></li>;
    })}</ul>
  </div>;
}

export default async function RecordsPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const filters=parseRecordFilters(await searchParams);
  // Records lists real incidents only. Modeled 2045 scenarios are fiction and appear on the forecast page instead.
  const all=latestRecords().filter((item)=>item.record.status!=="scenario-2045");
  const results=filterRecords(all,filters);
  const active=FILTER_KEYS.filter((key)=>filters[key]);
  const evidence=evidenceTotals(all);
  const tiers=tierBreakdown(all).filter((t)=>t.verified>0);
  const tierPeak=Math.max(1,...tiers.map((t)=>t.verified));
  const domains=countTags(all,"domains").slice(0,6);
  const modes=countTags(all,"modes").slice(0,8);
  const grid=harmGrid(all);
  // With no filter or search, the newest verified record leads the list as a large card.
  const featured=!active.length&&!filters.q?results[0]:undefined;
  const version=all[0]?.record.taxonomy.version??"v2026.1";
  return <AppShell active="records">
    <JsonLd data={sectionGraph("/records","CollectionPage")}/>
    <PageHero tone="teal" eyebrow={`Index · ${all.length} verified incidents`} title="Records"
      lede={<p>AI incidents that actually happened, each one verified and citing its sources with the time they were retrieved and a hash of what was retrieved. Nothing here is modeled or imagined.</p>}
      stats={[{value:all.length,label:"Verified incidents"},{value:evidence.publishers,label:"Publishers cited"},{value:`${evidence.hashed}/${evidence.sources}`,label:"Sources hashed"}]}
      // The search jumps to the results list (#list): the results sit several screens below this form, so a reload at the top looked like nothing happened.
      actions={<form action="/records#list" method="get" role="search" className="flex w-full max-w-xl gap-2">
        {FILTER_KEYS.map((key)=>filters[key]?<input key={key} type="hidden" name={key} value={filters[key]}/>:null)}
        <label htmlFor="q" className="sr-only">Search records</label>
        <input id="q" name="q" type="search" defaultValue={filters.q??""} placeholder="Search by ID, system, mode…" className="min-w-0 flex-1 rounded-full bg-white/[.07] px-4 py-2.5 text-sm text-white ring-1 ring-white/15 outline-none placeholder:text-white/50 focus:ring-white/60"/>
        <button type="submit" className="pill pill-active cursor-pointer">Search</button>
      </form>}
      visual={<RecordTimeline views={timelineViews(all,new Date(),{fromYear:RECORD_YEARS.from,toYear:RECORD_YEARS.to,split:RECORD_TIMELINE_SPLIT})} version={version}/>}/>

    <section aria-labelledby="glance" className="pt-8">
      <h2 id="glance" className="sr-only">The records at a glance</h2>
      <div className="grid gap-2 md:grid-cols-3">
        <div className="card p-6">
          <h3 className="t-title">Severity tier</h3>
          <ul className="mt-5 space-y-4">{tiers.map((t)=><li key={t.tier}>
            <Link scroll={false} transitionTypes={[SHUFFLE]} href={recordsQuery(filters,{tier:t.tier})} className="group block">
              <div className="flex items-baseline justify-between gap-3 text-[14px] group-hover:underline"><span>{taxonomyLabel(version,t.tier)}</span><span className="mono text-[12px] text-muted">{t.verified}</span></div>
              <div aria-hidden className="mt-1.5 h-2 rounded-full bg-[var(--line)]"><div className="h-full rounded-full bg-verified" style={{width:`${100*t.verified/tierPeak}%`}}/></div>
            </Link>
          </li>)}</ul>
          <p className="meta mt-5">How far each incident spread, from a single incident to a cascade across systems. Select one to filter the list.</p>
        </div>
        <div className="card p-6">
          <h3 className="t-title">Domains most affected</h3>
          <ul className="mt-5 space-y-3">{domains.map((d,i)=><li key={d.value}>
            <Link scroll={false} transitionTypes={[SHUFFLE]} href={recordsQuery(filters,{domain:d.value})} className="group block">
              <div className="flex items-baseline justify-between gap-3 text-[14px] group-hover:underline"><span>{filterLabel("domain",d.value)}</span><span className="mono text-[12px] text-muted">{d.count}</span></div>
              <div aria-hidden className={`hue-${(i%5)+1} mt-1.5 h-2 rounded-full bg-[var(--line)]`}><div className="hue-dot h-full rounded-full" style={{width:`${100*d.count/domains[0].count}%`}}/></div>
            </Link>
          </li>)}</ul>
        </div>
        <div className="card p-6">
          <h3 className="t-title">Failure modes</h3>
          <ul className="mt-5 flex flex-wrap gap-1.5">{modes.map((m)=>{
            const on=filters.mode===m.value;
            const definition=filterDefinition("mode",m.value);
            const tip=`mode-tip-${m.value}`;
            // Selecting a chip filters the list further down without scrolling, so the chip turns solid and a line
            // below says what the list now shows. Selecting it again clears the filter. The definition shows on
            // hover and keyboard focus, and screen readers hear it as the chip's description. It is out of the layout (not
            // just invisible) until then, so a tooltip near the right edge never makes the page scroll sideways.
            return <li key={m.value} className="group relative">
              <Link scroll={false} transitionTypes={[SHUFFLE]} href={recordsQuery(filters,{mode:on?null:m.value})} aria-current={on?"true":undefined} aria-describedby={definition?tip:undefined} className={`pill !py-1.5 !text-[13px] ${on?"pill-active":"hover:text-ink"}`}>{filterLabel("mode",m.value)} <span className={`mono text-[11px] ${on?"opacity-70":"text-muted"}`}>{m.count}</span></Link>
              {definition&&<span id={tip} role="tooltip" className="pointer-events-none absolute top-full left-0 z-20 mt-2 hidden w-64 max-w-[calc(100vw-2rem)] rounded-xl bg-ink px-3 py-2 text-[12.5px] leading-5 text-canvas shadow-lg group-hover:block group-focus-within:block">{definition}</span>}
            </li>;
          })}</ul>
          {filters.mode
            ?<p className="meta mt-5">Showing {results.length} {results.length===1?"record":"records"} with {filterLabel("mode",filters.mode)} in the <a href="#results" className="underline underline-offset-2 hover:text-ink">list below</a>. <Link scroll={false} transitionTypes={[SHUFFLE]} href={recordsQuery(filters,{mode:null})} className="underline underline-offset-2 hover:text-ink">Clear</Link></p>
            :<p className="meta mt-5">The most common modes across all {all.length} records. Hover over one for its definition; select it to filter the list.</p>}
        </div>
      </div>
    </section>

    <section aria-labelledby="harms" className="card mt-2 p-6 md:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="eyebrow">Harm profile</p><h2 id="harms" className="mt-2 text-2xl tracking-[-.02em]">Where each record does damage</h2></div>
        <p aria-hidden className="meta flex flex-wrap items-center gap-3">{["none","limited","material","severe"].map((level,i)=><span key={level} className="inline-flex items-center gap-1.5"><span className={`size-3 rounded-[3px] bg-rust ${HARM_FILL[i]}`}/>{HARM_WORD[level]}</span>)}<span className="inline-flex items-center gap-1.5"><span className="mono flex size-3 items-center justify-center rounded-[3px] text-[9px] ring-1 ring-[var(--line)]">?</span>Unknown</span></p>
      </div>
      {/* Phones: each record's ID and title sit on their own line above its four cells, so the table fits the
          screen without sideways scrolling. Wider screens keep the title in the first column. */}
      <div className="mt-6">
        <table className="w-full table-fixed border-separate border-spacing-[3px] text-left sm:table-auto">
          <thead><tr><th className="eyebrow pb-2 font-normal max-sm:hidden">Record</th>{HARM_DIMENSIONS.map((d)=><th key={d.key} scope="col" className="eyebrow pb-2 text-center font-normal max-sm:!text-[9px] max-sm:!tracking-[.04em] sm:w-[14%]">{d.label}</th>)}</tr></thead>
          <tbody>{grid.map((row)=>{const title=<Link href={`/records/${row.id}`} className="group flex min-w-0 items-baseline gap-2.5"><span className={`mono shrink-0 text-[12px] ${row.scenario?"text-scenario":"text-verified"}`}>{row.id}</span><span className="line-clamp-1 text-[13px] text-muted group-hover:text-ink group-hover:underline">{row.title}</span></Link>;return <Fragment key={row.id}>
          <tr className="sm:hidden"><th scope="row" colSpan={HARM_DIMENSIONS.length} className="pt-2.5 pb-0.5 font-normal">{title}</th></tr>
          <tr>
            <th scope="row" className="py-0.5 pr-4 font-normal max-sm:hidden">{title}</th>
            {HARM_DIMENSIONS.map((d)=>{const level=row.levels[d.key];const weight=HARM_WEIGHT[level];return <td key={d.key} className="p-0">
              <span title={`${d.label}: ${HARM_WORD[level]}`} className="relative flex h-8 items-center justify-center overflow-hidden rounded-[6px] ring-1 ring-[var(--line)]">
                {weight!==null&&<span aria-hidden className={`absolute inset-0 bg-rust ${HARM_FILL[weight]}`}/>}
                <span className={`relative mono text-[10px] ${weight!==null&&weight>=2?"text-white":"text-muted"}`}>{weight===null?"?":HARM_WORD[level]}</span>
              </span>
            </td>;})}
          </tr></Fragment>;})}</tbody>
        </table>
      </div>
      <p className="meta mt-4">Harm levels are part of each record and explained on its page. Unknown means the sources do not establish it; nothing is guessed.</p>
    </section>

    <ScrollToHash id="list"/>
    <section id="list" aria-labelledby="results" className="scroll-mt-24 pt-12">
      <nav aria-label="Filter records" className="card space-y-3 p-5 md:p-6">
        {PRIMARY.map((key)=><FacetRow key={key} facetKey={key} all={all} filters={filters}/>)}
        <details open={SECONDARY.some((key)=>filters[key])} className="group border-t hairline pt-3">
          <summary className="flex cursor-pointer list-none items-center gap-2 text-sm text-muted hover:text-ink [&::-webkit-details-marker]:hidden"><span aria-hidden className="inline-block transition-transform group-open:rotate-90">›</span>More filters: domain, failure mode, system class</summary>
          <div className="mt-3 space-y-3">{SECONDARY.map((key)=><FacetRow key={key} facetKey={key} all={all} filters={filters}/>)}</div>
        </details>
      </nav>

      <div className="mb-4 mt-8 flex flex-wrap items-center gap-2">
        <h2 id="results" className="eyebrow">{results.length} shown</h2>
        {active.map((key)=><Link scroll={false} transitionTypes={[SHUFFLE]} key={key} href={recordsQuery(filters,{[key]:null})} className="pill pill-sm">{filterLabel(key,filters[key]!)} <span aria-hidden>×</span><span className="sr-only">remove filter</span></Link>)}
        {filters.q&&<Link scroll={false} transitionTypes={[SHUFFLE]} href={recordsQuery(filters,{q:null})} className="pill pill-sm">“{filters.q}” <span aria-hidden>×</span><span className="sr-only">clear search</span></Link>}
      </div>
      {results.length?<>
        {featured&&<RecordRow record={featured.record} featured/>}
        {groupByYear(results.filter((item)=>item!==featured)).map((group)=><section key={group.key} aria-labelledby={`year-${group.key}`} className="pt-10 first:pt-6">
          <div className="mb-4 flex flex-wrap items-baseline gap-x-4 gap-y-1 border-t hairline pt-6">
            <h3 id={`year-${group.key}`} className="number text-[clamp(1.8rem,3vw,2.4rem)] leading-none tracking-[-.03em]">{group.label}</h3>
            <span className="meta">{group.items.length} {group.items.length===1?"incident":"incidents"}</span>
          </div>
          <div className="grid gap-2 lg:grid-cols-2">{group.items.map((item)=><CardMotion key={item.record.id} id={`record-${item.record.id}`}><RecordRow record={item.record}/></CardMotion>)}</div>
        </section>)}
      </>
        :<div className="card p-8"><p>No records match these filters.</p><p className="mt-2 text-sm text-muted">Records are only added with sources; nothing is filled in to make a list look complete.</p></div>}
    </section>
    <WeeklyBriefLink topic="New and updated incident records"/>
  </AppShell>;
}
