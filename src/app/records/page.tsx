import type {Metadata} from "next";
import Link from "next/link";
import {RecordRow} from "@/components/frontier/record-row";
import {AppShell} from "@/components/layout/app-shell";
import {filterLabel,recordsQuery} from "@/lib/frontier/filters";
import {FILTER_KEYS,facet,filterRecords,latestRecords,parseRecordFilters} from "@/lib/frontier/records";

export const metadata:Metadata={
  title:"Records",
  description:"Filterable index of sourced technology-risk incidents and clearly labelled 2045 scenarios, by class, failure mode, domain, severity tier and era.",
  alternates:{canonical:"/records"},
};

const FACET_TITLES:Record<(typeof FILTER_KEYS)[number],string>={status:"Status",era:"Era",tier:"Severity tier",mode:"Failure mode",domain:"Domain",class:"System class"};
const ORDER=["status","era","tier","domain","mode","class"] as const;

export default async function RecordsPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const filters=parseRecordFilters(await searchParams);
  const all=latestRecords();
  const results=filterRecords(all,filters);
  const active=FILTER_KEYS.filter((key)=>filters[key]);
  return <AppShell active="records">
    <header className="border-b hairline px-1 pt-10 pb-10 md:pt-16">
      <p className="eyebrow">Index · {all.length} records</p>
      <h1 className="display mt-4 text-[clamp(2.4rem,5vw,4.2rem)]">Records</h1>
      <p className="mt-5 max-w-2xl text-lg leading-8 text-muted"><span className="text-ink">Verified incidents</span> cite their sources with retrieval times and hashes. <span className="text-ink">2045 scenarios</span> are modelled futures, marked and filterable separately.</p>
      <form action="/records" method="get" role="search" className="mt-8 flex max-w-xl gap-2">
        {FILTER_KEYS.map((key)=>filters[key]?<input key={key} type="hidden" name={key} value={filters[key]}/>:null)}
        <label htmlFor="q" className="sr-only">Search records</label>
        <input id="q" name="q" type="search" defaultValue={filters.q??""} placeholder="Search by ID, system, mode…" className="min-w-0 flex-1 rounded-lg bg-surface px-4 py-2.5 text-sm text-ink shadow-[inset_0_0_0_1px_var(--line)] outline-none placeholder:text-muted focus:shadow-[inset_0_0_0_1px_var(--ink)]"/>
        <button type="submit" className="pill pill-active cursor-pointer">Search</button>
      </form>
    </header>

    <div className="grid gap-8 px-1 pt-8 lg:grid-cols-[17rem_1fr]">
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
