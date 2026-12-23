"use client";

import {useState} from "react";
import type {CapitalFlowMeaning,FlowDatum,Timeframe} from "@/lib/types/domain";
import {MoneyFlow} from "./money-flow";
import {TimeframeTabs} from "@/components/ui/timeframe-tabs";

const arrow={up:"↑",down:"↓",flat:"→"} as const;

export function MoneyFlowExplorer({datasets,meanings,initial="7D",todayLabel=false,showDetails=false}:{datasets:Record<Timeframe,FlowDatum[]>;meanings?:Record<Timeframe,CapitalFlowMeaning>;initial?:Timeframe;todayLabel?:boolean;showDetails?:boolean}){
  const [timeframe,setTimeframe]=useState<Timeframe>(initial);
  const labels=todayLabel?["Today","7D","30D","90D"]:["1D","7D","30D","90D"];
  const initialIndex=(["1D","7D","30D","90D"] as Timeframe[]).indexOf(initial);
  const meaning=meanings?.[timeframe];
  return <div>
    <div className="mb-7 flex justify-end"><TimeframeTabs labels={labels} initial={initialIndex} onChange={(label)=>setTimeframe(label==="Today"?"1D":label as Timeframe)}/></div>
    <MoneyFlow flows={datasets[timeframe]}/>
    {meaning&&<section className="mt-8 border-y bg-surface hairline px-5 py-7 md:px-7 md:py-9">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <p className="eyebrow text-ink">What does this mean?</p>
        <p className="font-mono text-xs font-semibold uppercase tracking-[.14em] text-muted">{meaning.timeframe} view</p>
      </div>
      <h3 className="mt-3 max-w-4xl text-2xl font-medium leading-tight tracking-[-.04em] md:text-3xl">{meaning.headline}</h3>
      <p className="mt-4 max-w-4xl text-base leading-7 text-muted">{meaning.summary}</p>
      <div className="mt-7 grid gap-7 md:grid-cols-2">
        <div className="border-t hairline pt-4">
          <p className="eyebrow text-ink">For the economy</p>
          <p className="mt-3 text-base leading-7 text-muted">{meaning.economy}</p>
        </div>
        <div className="border-t hairline pt-4">
          <p className="eyebrow text-ink">Where to look first</p>
          <p className="mt-3 text-base leading-7 text-muted">{meaning.investmentLens}</p>
        </div>
      </div>
      <div className="mt-7 flex flex-wrap gap-x-8 gap-y-3 border-t hairline pt-4 text-sm leading-6">
        <p><span className="font-semibold text-ink">Strongest evidence:</span> <span className="text-muted">{meaning.strongest.length?meaning.strongest.join(", "):"None yet"}</span></p>
        <p><span className="font-semibold text-ink">Not confirmed:</span> <span className="text-muted">{meaning.notConfirmed.length?meaning.notConfirmed.join(", "):"None"}</span></p>
        {meaning.unavailable.length>0&&<p><span className="font-semibold text-ink">Unavailable:</span> <span className="text-muted">{meaning.unavailable.join(", ")}</span></p>}
      </div>
      <p className="mt-6 max-w-4xl text-sm leading-6 text-muted">Use this as a research guide, not a personalized investment instruction. A short-term move can reverse, and no direction shown here guarantees a return.</p>
    </section>}
    {showDetails&&<div className="mt-8 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">{datasets[timeframe].map((flow)=><article key={flow.id} className={`signal-${flow.tone}-row border-t hairline px-4 py-5`}><div className="flex items-baseline justify-between gap-4"><p className="eyebrow text-ink">{flow.label}</p><p className="font-mono text-[11px] uppercase tracking-wider text-muted">{flow.asOf&&flow.asOf!=="Unavailable"?`As of ${flow.asOf}`:"Source pending"}</p></div>{flow.supportingIndicators?.length?<div className="mt-4 space-y-2">{flow.supportingIndicators.map((item)=><div key={item.indicator} title={item.explanation} className="flex items-center justify-between gap-4 text-sm"><span className="text-muted">{item.indicator}</span><span className={`flex items-center gap-2 font-mono ${item.direction==="up"?"positive":item.direction==="down"?"negative":"text-muted"}`}><span aria-hidden="true" className="text-xl font-semibold leading-none">{arrow[item.direction]}</span>{item.formattedChange}</span></div>)}</div>:<p className="mt-4 text-sm leading-6 text-muted">No verified proxy is connected. TIDE does not substitute a mock direction.</p>}</article>)}</div>}
  </div>;
}
