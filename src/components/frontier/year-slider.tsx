"use client";
import {useState} from "react";
import Link from "next/link";
import type {YearView} from "@/lib/frontier/year-view";

const KIND:Record<string,string>={forecast:"Forecast",goal:"Stated goal",extrapolation:"Trend, if it held"};
const MARKS=[2022,2026,2030,2035,2040,2045];

/** Drag through the years: which forecasts should be true by then, where the sourced trends point, and what others
 *  expect. All values come precomputed from year-view.ts; this component only chooses which year to show. */
export function YearSlider({views,thisYear,initial=2030}:{views:YearView[];thisYear:number;initial?:number}){
  const first=views[0].year,last=views[views.length-1].year;
  const [year,setYear]=useState(Math.min(Math.max(initial,first),last));
  const view=views.find((v)=>v.year===year)??views[0];
  const ahead=year-thisYear;
  const pct=(y:number)=>`${((y-first)/(last-first))*100}%`;
  return <div className="glow-panel glow-amber rounded-[20px] px-6 py-7 md:px-10 md:py-9">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="eyebrow text-inverse-muted">Pick a year</p>
        <p aria-live="polite" className="number mt-1 text-[clamp(3.5rem,9vw,6.5rem)] leading-[.85] tracking-[-.05em] text-white">{year}</p>
      </div>
      <p className="mono pb-2 text-[12px] text-inverse-muted">{ahead===0?"This year: what has been measured so far":ahead<0?`${-ahead} ${ahead===-1?"year":"years"} ago · measured, not projected`:`${ahead} ${ahead===1?"year":"years"} from now · projections, not facts`}</p>
    </div>
    <div className="relative mt-6">
      <input type="range" min={first} max={last} step={1} value={year} onChange={(e)=>setYear(Number(e.target.value))}
        aria-label="Year" aria-valuetext={`${year}: ${view.dueBy.length} forecasts due`}
        className="w-full cursor-pointer accent-[#f2a12d]"/>
      <div aria-hidden className="relative mt-1 h-4">{MARKS.map((m)=><button key={m} type="button" tabIndex={-1} onClick={()=>setYear(m)} style={{left:pct(m)}} className="mono absolute -translate-x-1/2 text-[11px] text-inverse-muted hover:text-white">{m}</button>)}</div>
    </div>

    <div className="mt-8 grid gap-6 lg:grid-cols-3">
      {ahead<=0?<section aria-label={`What happened in ${year}`}>
        <h3 className="eyebrow text-inverse-muted">What happened in {year}</h3>
        {view.milestones.map((m)=><div key={m.date} className="mt-3 rounded-xl bg-[#f2a12d]/[.12] p-3 ring-1 ring-[#f2a12d]/30">
          <p className="mono text-[11px] text-[#f2b33d]">{new Date(`${m.date}T00:00:00Z`).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"})}</p>
          <p className="mt-1 text-[15px] leading-snug text-white">{m.what}</p>
          <a href={m.source.url} target="_blank" rel="noreferrer" className="mt-1 inline-block text-[12px] text-inverse-muted underline hover:text-white">{m.source.name}</a>
        </div>)}
        <p className="number mt-3 text-[2.4rem] leading-none text-white">{view.incidents.length}<span className="ml-2 text-base font-normal tracking-normal text-inverse-muted">verified {view.incidents.length===1?"incident":"incidents"}</span></p>
        {view.incidents.length?<ul className="mt-4 space-y-2">{view.incidents.slice(0,6).map((r)=><li key={r.id}><Link href={`/records/${r.id}`} className="flex gap-2 text-[14px] leading-snug text-white/90 hover:underline">
          <span className="mono shrink-0 text-[11px] text-verified">{r.occurred.slice(0,7)}</span><span>{r.title}</span>
        </Link></li>)}</ul>:<p className="mt-4 text-sm text-inverse-muted">None on our records for this year.</p>}
        {view.incidents.length>6&&<p className="mono mt-2 text-[11px] text-inverse-muted">and {view.incidents.length-6} more on <Link href="/records" className="underline hover:text-white">Records</Link></p>}
      </section>
      :<section aria-label={`Forecasts due by ${year}`}>
        <h3 className="eyebrow text-inverse-muted">Should be true by {year}</h3>
        <p className="number mt-2 text-[2.4rem] leading-none text-white">{view.dueBy.length}<span className="ml-2 text-base font-normal tracking-normal text-inverse-muted">of our forecasts</span></p>
        {view.dueBy.length?<ul className="mt-4 space-y-2">{view.dueBy.slice(-8).reverse().map((f)=><li key={f.id}><a href={`#${f.id}`} className="flex gap-2 text-[14px] leading-snug text-white/90 hover:underline">
          <span className={`mono shrink-0 text-[11px] ${f.horizon===year?"text-[#f2b33d]":"text-inverse-muted"}`}>{f.id}</span><span>{f.claim}</span>
        </a></li>)}</ul>:<p className="mt-4 text-sm text-inverse-muted">None yet. Our first forecasts fall due in 2030.</p>}
        {view.dueBy.length>8&&<p className="mono mt-2 text-[11px] text-inverse-muted">and {view.dueBy.length-8} more due earlier</p>}
      </section>}

      <section aria-label={`Trends in ${year}`}>
        <h3 className="eyebrow text-inverse-muted">Where the trends point</h3>
        <ul className="mt-3 space-y-3">{view.trends.map((t)=><li key={t.key} className="rounded-xl bg-white/[.06] p-3 ring-1 ring-white/10">
          <a href={`#trend-${t.key}`} className="block text-[13px] leading-snug text-inverse-muted hover:text-white">{t.title}</a>
          <p className="mt-1 flex flex-wrap items-baseline gap-x-2"><span className="number text-xl text-white">{t.value}</span>
            <span className={`mono text-[10.5px] ${t.kind==="measured"?"text-verified":"text-[#f2b33d]"}`}>{t.kind==="measured"?`measured${t.asOf?` · latest from ${t.asOf}`:""}`:"if the trend held"}{t.stale?" · stale data":""}</span></p>
          {t.range&&<p className="mono mt-0.5 text-[10.5px] text-inverse-muted">95% range {t.range}</p>}
        </li>)}</ul>
      </section>

      <section aria-label={`Expectations for ${year}`}>
        <h3 className="eyebrow text-inverse-muted">Expected that year</h3>
        {view.crossings.length+view.outside.length?<ul className="mt-3 space-y-3">
          {view.crossings.map((c)=><li key={c.label}><a href={c.href} className="text-[14px] leading-snug text-white hover:underline">{c.label}</a><p className="mono mt-0.5 text-[11px] text-inverse-muted">{c.detail}</p></li>)}
          {view.outside.map((o)=><li key={`${o.by}-${o.what}`}><p className="text-[14px] leading-snug text-white">{o.what}</p><p className="mt-0.5 text-[12px] leading-5 text-inverse-muted">{KIND[o.kind]} · {o.who} · {o.by}</p>{o.terms&&<p className="mt-0.5 text-[12px] leading-5 text-inverse-muted">{o.terms}</p>}</li>)}
        </ul>:<p className="mt-3 text-sm text-inverse-muted">{ahead<0?"This year is history: everything shown here was measured.":"Nobody we track has put a date on this year. Try another."}</p>}
        <p className="mt-4 text-[12px] leading-5 text-inverse-muted"><a href="#others" className="underline hover:text-white">Every outside forecast</a> · <a href="#timeline" className="underline hover:text-white">the full timeline</a></p>
      </section>
    </div>
  </div>;
}
