import type {Metadata} from "next";
import Link from "next/link";
import {RecordRow} from "@/components/frontier/record-row";
import {AppShell} from "@/components/layout/app-shell";
import {PageHero} from "@/components/layout/page-hero";
import {taxonomyLabel} from "@/lib/frontier/presentation";
import {HARM_DIMENSIONS,HARM_WEIGHT,countTags,evidenceTotals,harmGrid,tierBreakdown} from "@/lib/frontier/records-insights";
import {filterLabel,recordsQuery} from "@/lib/frontier/filters";
import {FILTER_KEYS,facet,filterRecords,latestRecords,parseRecordFilters,recordsByMonth} from "@/lib/frontier/records";

export const metadata:Metadata={
  title:"Records",
  description:"Filterable index of sourced technology-risk incidents and clearly labelled 2045 scenarios, by class, failure mode, domain, severity tier and era.",
  alternates:{canonical:"/records"},
};

const FACET_TITLES:Record<(typeof FILTER_KEYS)[number],string>={status:"Status",era:"Era",tier:"Severity tier",mode:"Failure mode",domain:"Domain",class:"System class"};
const ORDER=["status","era","tier","domain","mode","class"] as const;

const HARM_FILL=["opacity-[.12]","opacity-40","opacity-70","opacity-100"];
const HARM_WORD:Record<string,string>={none:"None",limited:"Limited",material:"Material",severe:"Severe",unknown:"Unknown"};

export default async function RecordsPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const filters=parseRecordFilters(await searchParams);
  const all=latestRecords();
  const results=filterRecords(all,filters);
  const active=FILTER_KEYS.filter((key)=>filters[key]);
  const verified=all.filter((item)=>item.record.status!=="scenario-2045");
  const scenarios=all.length-verified.length;
  const evidence=evidenceTotals(all);
  const months=recordsByMonth(verified,2025,2026);
  const peak=Math.max(1,...months.map((m)=>m.count));
  const tiers=tierBreakdown(all);
  const tierPeak=Math.max(1,...tiers.map((t)=>t.verified+t.scenario));
  const domains=countTags(all,"domains").slice(0,6);
  const modes=countTags(all,"modes").slice(0,8);
  const grid=harmGrid(all);
  const version=all[0]?.record.taxonomy.version??"v2026.1";
  return <AppShell active="records">
    <PageHero tone="teal" tag={`Index · ${all.length} records`} title={<>Records<span className="text-inverse-muted">, on the record.</span></>}
      lede={<p><span className="text-white">Verified incidents</span> cite their sources with retrieval times and hashes. <span className="text-white">2045 scenarios</span> are modelled futures, marked and filterable separately.</p>}
      stats={[{value:verified.length,label:"Verified"},{value:scenarios,label:"2045 scenarios"},{value:`${evidence.hashed}/${evidence.sources}`,label:"Sources hashed"}]}
      actions={<form action="/records" method="get" role="search" className="flex w-full max-w-xl gap-2">
        {FILTER_KEYS.map((key)=>filters[key]?<input key={key} type="hidden" name={key} value={filters[key]}/>:null)}
        <label htmlFor="q" className="sr-only">Search records</label>
        <input id="q" name="q" type="search" defaultValue={filters.q??""} placeholder="Search by ID, system, mode…" className="min-w-0 flex-1 rounded-full bg-white/[.07] px-4 py-2.5 text-sm text-white ring-1 ring-white/15 outline-none placeholder:text-white/50 focus:ring-white/60"/>
        <button type="submit" className="pill pill-active cursor-pointer">Search</button>
      </form>}
      visual={<figure className="rounded-2xl bg-black/25 p-5 ring-1 ring-white/10">
        <figcaption className="flex items-baseline justify-between gap-3"><span className="eyebrow !text-inverse-muted">Verified incidents by month</span><span className="mono text-[11px] text-inverse-muted">2025 → 2026</span></figcaption>
        <div aria-hidden className="mt-5 flex h-36 items-end gap-[3px]">{months.map((m)=><div key={m.month} title={`${m.month}: ${m.count}`} className="flex h-full flex-1 items-end"><div className="w-full rounded-t-[4px] bg-[#3ddbc4]" style={{height:m.count?`${Math.max(8,100*m.count/peak)}%`:"2px",opacity:m.count?1:.25}}/></div>)}</div>
        <div aria-hidden className="mono mt-2 flex justify-between text-[10px] text-inverse-muted"><span>Jan 2025</span><span>Jan 2026</span><span>Dec 2026</span></div>
        <div className="mt-5 flex items-center gap-3 border-t border-white/10 pt-4">
          <span className="eyebrow !text-inverse-muted">Then 2045</span>
          <span aria-hidden className="flex gap-1.5">{Array.from({length:scenarios},(_,i)=><span key={i} className="size-3 rounded-full bg-[#f2b33d]"/>)}</span>
          <span className="text-[13px] text-inverse-muted">{scenarios} modelled scenarios</span>
        </div>
        <ul className="sr-only">{months.filter((m)=>m.count).map((m)=><li key={m.month}>{m.month}: {m.count} verified</li>)}</ul>
      </figure>}/>

    <section aria-labelledby="glance" className="pt-8">
      <h2 id="glance" className="sr-only">The records at a glance</h2>
      <div className="grid gap-2 md:grid-cols-3">
        <div className="card p-6">
          <p className="eyebrow">Severity tier</p>
          <ul className="mt-5 space-y-4">{tiers.map((t)=><li key={t.tier}>
            <div className="flex items-baseline justify-between gap-3 text-[14px]"><span>{taxonomyLabel(version,t.tier)}</span><span className="mono text-[12px] text-muted">{t.verified+t.scenario}</span></div>
            <div aria-hidden className="mt-1.5 flex h-2 gap-[2px] rounded-full" style={{width:`${100*(t.verified+t.scenario)/tierPeak}%`}}>
              {t.verified>0&&<span className="h-full rounded-full bg-verified" style={{flex:t.verified}}/>}
              {t.scenario>0&&<span className="h-full rounded-full bg-scenario" style={{flex:t.scenario}}/>}
            </div>
            <p className="sr-only">{t.verified} verified, {t.scenario} scenarios</p>
          </li>)}</ul>
          <p className="meta mt-5 flex gap-4"><span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-verified"/>Verified</span><span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-scenario"/>2045 scenario</span></p>
        </div>
        <div className="card p-6">
          <p className="eyebrow">Domains most affected</p>
          <ul className="mt-5 space-y-3">{domains.map((d,i)=><li key={d.value}>
            <Link href={recordsQuery(filters,{domain:d.value})} className="group block">
              <div className="flex items-baseline justify-between gap-3 text-[14px] group-hover:underline"><span>{filterLabel("domain",d.value)}</span><span className="mono text-[12px] text-muted">{d.count}</span></div>
              <div aria-hidden className={`hue-${(i%5)+1} mt-1.5 h-2 rounded-full bg-[var(--line)]`}><div className="hue-dot h-full rounded-full" style={{width:`${100*d.count/domains[0].count}%`}}/></div>
            </Link>
          </li>)}</ul>
        </div>
        <div className="card p-6">
          <p className="eyebrow">Failure modes</p>
          <ul className="mt-5 flex flex-wrap gap-1.5">{modes.map((m)=><li key={m.value}><Link href={recordsQuery(filters,{mode:m.value})} className="pill !py-1.5 !text-[13px] hover:text-ink">{filterLabel("mode",m.value)} <span className="mono text-[11px] text-muted">{m.count}</span></Link></li>)}</ul>
          <p className="meta mt-5">The most common modes across all {all.length} records. Select one to filter the list.</p>
        </div>
      </div>
    </section>

    <section aria-labelledby="harms" className="card mt-2 p-6 md:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="eyebrow">Harm profile</p><h2 id="harms" className="mt-2 text-2xl tracking-[-.02em]">Where each record does damage</h2></div>
        <p aria-hidden className="meta flex flex-wrap items-center gap-3">{["none","limited","material","severe"].map((level,i)=><span key={level} className="inline-flex items-center gap-1.5"><span className={`size-3 rounded-[3px] bg-rust ${HARM_FILL[i]}`}/>{HARM_WORD[level]}</span>)}<span className="inline-flex items-center gap-1.5"><span className="mono flex size-3 items-center justify-center rounded-[3px] text-[9px] ring-1 ring-[var(--line)]">?</span>Unknown</span></p>
      </div>
      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[34rem] border-separate border-spacing-[3px] text-left">
          <thead><tr><th className="eyebrow pb-2 font-normal">Record</th>{HARM_DIMENSIONS.map((d)=><th key={d.key} scope="col" className="eyebrow w-[14%] pb-2 text-center font-normal">{d.label}</th>)}</tr></thead>
          <tbody>{grid.map((row)=><tr key={row.id}>
            <th scope="row" className="py-0.5 pr-4 font-normal"><Link href={`/records/${row.id}`} className="group flex items-baseline gap-2.5"><span className={`mono shrink-0 text-[12px] ${row.scenario?"text-scenario":"text-verified"}`}>{row.id}</span><span className="line-clamp-1 text-[13px] text-muted group-hover:text-ink group-hover:underline">{row.title}</span></Link></th>
            {HARM_DIMENSIONS.map((d)=>{const level=row.levels[d.key];const weight=HARM_WEIGHT[level];return <td key={d.key} className="p-0">
              <span title={`${d.label}: ${HARM_WORD[level]}`} className="relative flex h-8 items-center justify-center overflow-hidden rounded-[6px] ring-1 ring-[var(--line)]">
                {weight!==null&&<span aria-hidden className={`absolute inset-0 bg-rust ${HARM_FILL[weight]}`}/>}
                <span className={`relative mono text-[10px] ${weight!==null&&weight>=2?"text-white":"text-muted"}`}>{weight===null?"?":HARM_WORD[level]}</span>
              </span>
            </td>;})}
          </tr>)}</tbody>
        </table>
      </div>
      <p className="meta mt-4">Harm levels are part of each record and explained on its page. Unknown means the sources do not establish it; nothing is guessed.</p>
    </section>

    <div id="list" className="grid gap-8 px-1 pt-12 lg:grid-cols-[17rem_1fr]">
      <aside aria-label="Filters" className="space-y-6">
        {ORDER.map((key)=>{
          const values=facet(all,key);
          return <div key={key}>
            <p className="eyebrow">{FACET_TITLES[key]}</p>
            <ul className="mt-2 flex flex-wrap gap-1.5 lg:flex-col lg:gap-0.5">
              {values.map(({value,count})=>{
                const on=filters[key]===value;
                return <li key={value}><Link href={recordsQuery(filters,{[key]:on?null:value})} aria-current={on?"true":undefined}
                  className={`flex items-center justify-between gap-3 rounded-md px-2.5 py-1.5 text-[13px] ${on?"bg-ink text-canvas":"text-muted hover:bg-raised hover:text-ink"}`}>
                  <span>{filterLabel(key,value)}</span><span className="mono text-[11px] opacity-80">{count}</span></Link></li>;
              })}
            </ul>
          </div>;
        })}
      </aside>
      <section aria-labelledby="results">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <h2 id="results" className="eyebrow">{results.length} shown</h2>
          {active.map((key)=><Link key={key} href={recordsQuery(filters,{[key]:null})} className="pill !py-1 !text-[12px]">{filterLabel(key,filters[key]!)} <span aria-hidden>×</span><span className="sr-only">remove filter</span></Link>)}
          {filters.q&&<Link href={recordsQuery(filters,{q:null})} className="pill !py-1 !text-[12px]">“{filters.q}” <span aria-hidden>×</span><span className="sr-only">clear search</span></Link>}
        </div>
        {results.length?<div className="grid gap-2">{results.map((item)=><RecordRow key={item.record.id} record={item.record}/>)}</div>
          :<div className="card p-8"><p>No records match these filters.</p><p className="mt-2 text-sm text-muted">Records are only added with sources; nothing is filled in to make a list look complete.</p></div>}
      </section>
    </div>
  </AppShell>;
}
