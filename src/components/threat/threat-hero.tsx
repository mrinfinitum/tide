import Link from "next/link";
import type {ThreatIndexResult} from "@/lib/threat/engine";
import {CATEGORY_DEFINITIONS} from "@/lib/threat/taxonomy";
import type {FeedFreshness} from "@/lib/threat/live";
import {formatDateTime} from "./format";

export function ThreatHero({index,feeds,error}:{index:ThreatIndexResult|null;feeds:FeedFreshness;error:string|null}){
  const live=index?.status==="live"&&index.score!==null;
  const tone=!live?"":index.score!>=60?"!text-inverse-negative":index.score!>=40?"text-inverse-text":"!text-inverse-positive";
  return <section className="glow-panel grid gap-10 px-6 py-10 md:grid-cols-[1fr_.9fr] md:px-10 md:py-14" id="full-dashboard">
    <div>
      <p className="tag !bg-white !text-black">AI Threat Index · last {index?.windowDays??7} days</p>
      <div className="mt-6 flex flex-wrap items-end gap-x-4 gap-y-2">
        <p className="number text-[clamp(7rem,15vw,13rem)] leading-[.8]">{live?Math.round(index.score!):"—"}</p>
        <p className="mb-3 text-sm font-medium uppercase tracking-[.09em] text-inverse-muted">/ 100</p>
      </div>
      <p className={`display mt-5 text-[clamp(2.25rem,4.5vw,4rem)] ${tone}`}>{error?"Unavailable":index?.level??"Insufficient data"}</p>
      {index&&<p className="eyebrow mt-5 !text-inverse-muted">Model v{index.version} · {Math.round(index.confidence*100)}% of window classified · as of {formatDateTime(index.asOf)}</p>}
      {feeds.stale&&<p className="eyebrow mt-2 !text-inverse-negative">{feeds.minutesSinceRun===null?"No completed news ingestion yet":`Stale · feeds last refreshed ${feeds.minutesSinceRun<120?`${feeds.minutesSinceRun} min`:`${Math.round(feeds.minutesSinceRun/60)} hours`} ago`}</p>}
    </div>
    <div className="flex flex-col justify-end gap-4">
      {error?<p className="text-lg leading-8 text-inverse-muted">Threat data could not be loaded ({error}). TIDE does not substitute estimated values.</p>
        :<p className="text-lg leading-8 text-inverse-muted">{index?.explanation}</p>}
      {live&&<div className="grid grid-cols-3 gap-2">
        {[
          {value:index.counts.relevantStories,label:"Threat stories"},
          {value:Math.round(index.breadthScore),label:"Breadth"},
          {value:Math.round(index.peakScore),label:`Peak${index.peakCategory?` · ${CATEGORY_DEFINITIONS[index.peakCategory].short}`:""}`},
        ].map((stat)=><div key={stat.label} className="rounded-2xl bg-white/[.06] p-4 ring-1 ring-white/10 backdrop-blur-sm"><p className="number text-4xl">{stat.value}</p><p className="eyebrow mt-2 !text-inverse-muted">{stat.label}</p></div>)}
      </div>}
      <Link href="/news" className="accent-card group flex items-end justify-between rounded-2xl p-5">
        <span className="max-w-[16rem] text-xl leading-tight font-light tracking-[-.02em]">Read every story behind this week&rsquo;s score</span>
        <span aria-hidden className="text-xl transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">↗</span>
      </Link>
    </div>
  </section>;
}
