import Link from "next/link";
import type {ThreatIndexResult} from "@/lib/threat/engine";
import {THREAT_INDEX_CONFIG} from "@/lib/threat/engine";
import {CATEGORY_DEFINITIONS} from "@/lib/threat/taxonomy";
import type {FeedFreshness} from "@/lib/threat/live";
import {formatDateTime} from "./format";
import {ThreatMeter} from "./threat-meter";

export function ThreatHero({index,feeds,error,sourceCount}:{index:ThreatIndexResult|null;feeds:FeedFreshness;error:string|null;sourceCount:number}){
  const live=index?.status==="live"&&index.score!==null;
  const level=error?"Unavailable":live?index.level:"Insufficient data";
  return <section className="glow-panel hero-frame grid items-center gap-10 px-6 py-10 md:px-10 md:py-14 lg:grid-cols-[1.1fr_.9fr]" id="full-dashboard">
    <div className="order-2 lg:order-1">
      <p className="eyebrow kicker !text-inverse-muted [--kicker:var(--accent-from)]">AI threat intelligence · last {index?.windowDays??7} days</p>
      <h1 className="display mt-4 text-[clamp(2.75rem,6vw,5.25rem)] leading-[.95]">AI Threat Index</h1>
      <p className="mt-5 max-w-xl text-lg leading-8 text-pretty text-inverse-muted">How much measurable pressure AI is putting on people, work, and critical systems this week, built from news, incident reports, and official sources, and scored transparently.</p>
      {error?<p className="mt-6 max-w-xl text-base leading-7 text-inverse-muted">Threat data could not be loaded ({error}). TIDE does not substitute estimated values.</p>
        :index&&<p className="mt-6 max-w-xl text-sm leading-6 text-inverse-muted">{index.explanation}</p>}
      {live&&<div className="mt-7 grid max-w-xl grid-cols-3 gap-2">
        {[
          {value:index.counts.relevantStories,label:"Threat stories"},
          {value:Math.round(index.breadthScore),label:"Breadth"},
          {value:Math.round(index.peakScore),label:`Peak${index.peakCategory?` · ${CATEGORY_DEFINITIONS[index.peakCategory].short}`:""}`},
        ].map((stat)=><div key={stat.label} className="stat-tile backdrop-blur-sm"><p className="number text-3xl">{stat.value}</p><p className="eyebrow mt-2 !text-inverse-muted">{stat.label}</p></div>)}
      </div>}
      <div className="mt-7 flex flex-wrap items-center gap-2">
        <Link href="/news" className="pill pill-active">Read the stories behind it →</Link>
        <span className="pill pill-sm text-muted">{sourceCount} sources · {index?.counts.storiesInWindow??0} classified stories in window</span>
      </div>
      {index&&<p className="eyebrow mt-6 !text-inverse-muted">Model v{index.version} · {Math.round(index.confidence*100)}% of window classified · as of {formatDateTime(index.asOf)}</p>}
      {feeds.stale&&<p className="eyebrow mt-2 !text-inverse-negative">{feeds.minutesSinceRun===null?"No completed news ingestion yet":`Stale · feeds last refreshed ${feeds.minutesSinceRun<120?`${feeds.minutesSinceRun} min`:`${Math.round(feeds.minutesSinceRun/60)} hours`} ago`}</p>}
    </div>
    <div className="order-1 lg:order-2"><ThreatMeter score={live?index.score:null} levels={THREAT_INDEX_CONFIG.levels} level={level}/></div>
  </section>;
}
