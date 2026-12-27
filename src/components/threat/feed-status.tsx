import type {FeedFreshness} from "@/lib/threat/live";
import {SCORED_SOURCES} from "@/lib/threat/sources";
import {SOURCE_KIND_LABELS} from "@/lib/threat/taxonomy";
import {formatDateTime} from "./format";

export function FeedStatus({feeds}:{feeds:FeedFreshness}){
  const failed=new Map((feeds.lastRun?.errors??[]).map((error)=>[error.source,error.message]));
  return <div>
    <p className={`px-1 text-sm ${feeds.stale?"text-rust":"text-muted"}`}>{feeds.lastRun?.completedAt?`Last ingestion ${formatDateTime(feeds.lastRun.completedAt)} · ${feeds.lastRun.successful} of ${feeds.lastRun.successful+feeds.lastRun.failed} sources responded · ${feeds.lastRun.written} new stories${feeds.stale?" · Stale":""}`:"No completed news ingestion yet."}</p>
    <ul className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{SCORED_SOURCES.map((source)=>{const error=failed.get(source.slug);return <li key={source.slug} className="card flex items-baseline justify-between gap-4 !rounded-inner px-4 py-3 text-sm">
      <span>{source.name}<span className="t-source ml-2">{SOURCE_KIND_LABELS[source.kind]}</span></span>
      <span className={`eyebrow flex items-center gap-1.5 ${error?"!text-rust":""}`} title={error}>{feeds.lastRun&&<span aria-hidden className={`h-1.5 w-1.5 rounded-full ${error?"bg-rust":"bg-sea"}`}/>}{!feeds.lastRun?"—":error?"Failed":"OK"}</span>
    </li>;})}</ul>
  </div>;
}
