import type {ThreatIndexResult} from "@/lib/threat/engine";
import {CATEGORY_DEFINITIONS} from "@/lib/threat/taxonomy";
import type {FeedFreshness} from "@/lib/threat/live";
import {formatDateTime} from "./format";

export function ThreatHero({index,feeds,error}:{index:ThreatIndexResult|null;feeds:FeedFreshness;error:string|null}){
  const live=index?.status==="live"&&index.score!==null;
  const tone=!live?"":index.score!>=60?"!text-inverse-negative":index.score!>=40?"text-inverse-text":"!text-inverse-positive";
  return <section className="grid gap-10 bg-inverse px-5 py-10 text-inverse-text md:grid-cols-[.8fr_1fr] md:px-10 md:py-14" id="full-dashboard">
    <div>
      <p className="eyebrow !text-inverse-muted">AI Threat Index · last {index?.windowDays??7} days</p>
      <div className="mt-5 flex flex-wrap items-end gap-x-4 gap-y-2">
        <p className="number text-8xl leading-none md:text-9xl">{live?Math.round(index.score!):"—"}</p>
        <p className="mb-2 font-mono text-sm font-semibold uppercase tracking-[.14em] text-inverse-muted md:mb-3">Out of 100</p>
      </div>
      <p className={`mt-4 text-[clamp(2rem,4vw,3.5rem)] font-medium uppercase leading-[.9] tracking-[-.05em] ${tone}`}>{error?"Unavailable":index?.level??"Insufficient data"}</p>
      {index&&<p className="eyebrow mt-5 !text-inverse-muted">Model v{index.version} · {Math.round(index.confidence*100)}% of window classified · as of {formatDateTime(index.asOf)}</p>}
      {feeds.stale&&<p className="eyebrow mt-2 !text-inverse-negative">{feeds.minutesSinceRun===null?"No completed news ingestion yet":`Stale · feeds last refreshed ${feeds.minutesSinceRun<120?`${feeds.minutesSinceRun} min`:`${Math.round(feeds.minutesSinceRun/60)} hours`} ago`}</p>}
    </div>
    <div className="flex flex-col justify-end gap-6 md:border-l md:border-inverse-line md:pl-10">
      {error?<p className="text-lg leading-8 text-inverse-muted">Threat data could not be loaded ({error}). TIDE does not substitute estimated values.</p>
        :<p className="text-lg leading-8 text-inverse-muted">{index?.explanation}</p>}
      {live&&<div className="grid grid-cols-3 gap-6 border-t border-inverse-line pt-6">
        <div><p className="number text-4xl">{index.counts.relevantStories}</p><p className="eyebrow mt-2 !text-inverse-muted">Threat stories</p></div>
        <div><p className="number text-4xl">{Math.round(index.breadthScore)}</p><p className="eyebrow mt-2 !text-inverse-muted">Breadth</p></div>
        <div><p className="number text-4xl">{Math.round(index.peakScore)}</p><p className="eyebrow mt-2 !text-inverse-muted">Peak{index.peakCategory?` · ${CATEGORY_DEFINITIONS[index.peakCategory].short}`:""}</p></div>
      </div>}
    </div>
  </section>;
}
