import Link from "next/link";
import type {NewsDeskRow} from "@/lib/data/repositories/news";
import {deskQuery,maxSeverity,type DeskFilters} from "@/lib/threat/news-desk";
import {CATEGORY_DEFINITIONS,DOMAIN_LABELS,NEWS_DOMAINS,SEVERITY_LABELS,SOURCE_KIND_LABELS,STAGE_LABELS,THREAT_CATEGORIES,isThreatCategory,type NewsDomain} from "@/lib/threat/taxonomy";
import {relativeTime,severityClass} from "@/components/threat/format";
import {splitHeadline,summaryEchoesHeadline} from "@/lib/headline";

function Chip({href,active,children}:{href:string;active:boolean;children:React.ReactNode}){
  return <Link href={`/news${href}`} aria-current={active?"true":undefined} className={`pill whitespace-nowrap !py-1 !text-[13px] ${active?"pill-active":"text-muted hover:text-ink"}`}>{children}</Link>;
}

function FilterRow({label,children}:{label:string;children:React.ReactNode}){
  return <div className="grid gap-2 sm:grid-cols-[6.5rem_1fr] sm:items-baseline"><p className="meta">{label}</p><div className="flex flex-wrap gap-1.5">{children}</div></div>;
}

export function NewsFilters({filters}:{filters:DeskFilters}){
  return <div className="card grid gap-3 p-5 md:p-6">
    <FilterRow label="Show"><Chip href={deskQuery(filters,{view:"threats"})} active={filters.view==="threats"}>Threat stories</Chip><Chip href={deskQuery(filters,{view:"all"})} active={filters.view==="all"}>All stories</Chip></FilterRow>
    <FilterRow label="Threat type"><Chip href={deskQuery(filters,{category:null})} active={!filters.category}>All</Chip>{THREAT_CATEGORIES.map((category)=><Chip key={category} href={deskQuery(filters,{category})} active={filters.category===category}>{CATEGORY_DEFINITIONS[category].short}</Chip>)}</FilterRow>
    <FilterRow label="Area"><Chip href={deskQuery(filters,{domain:null})} active={!filters.domain}>All</Chip>{NEWS_DOMAINS.filter((domain)=>domain!=="other").map((domain)=><Chip key={domain} href={deskQuery(filters,{domain})} active={filters.domain===domain}>{DOMAIN_LABELS[domain]}</Chip>)}</FilterRow>
  </div>;
}

const DOT=["bg-[var(--line)]","bg-muted","bg-ink","bg-rust","bg-rust"];

function ClassificationLine({row}:{row:NewsDeskRow}){
  const classification=row.classification;
  if(!classification)return <p className="meta mt-2.5">Awaiting classification</p>;
  if(classification.status==="refused")return <p className="meta mt-2.5">Not classified: the model declined this story</p>;
  if(!classification.relevant)return <p className="meta mt-2.5">Not a threat signal</p>;
  const signals=classification.signals.filter((signal)=>isThreatCategory(signal.category));
  return <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]">
    {signals.map((signal)=>{const level=Math.min(4,Math.max(0,signal.severity));return <span key={signal.category} className="inline-flex items-center gap-1.5">
      <span aria-hidden className={`size-1.5 rounded-full ${DOT[level]}`}/><span className="font-medium">{CATEGORY_DEFINITIONS[signal.category].short}</span><span className={severityClass(signal.severity)}>{SEVERITY_LABELS[level].toLowerCase()} risk</span>
    </span>;})}
    {classification.stage&&<span className="text-muted">{STAGE_LABELS[classification.stage]}</span>}
  </div>;
}

export function NewsDeskList({rows,now}:{rows:readonly NewsDeskRow[];now:number}){
  if(rows.length===0)return <div className="card px-6 py-10"><p className="font-medium">No stories match these filters yet.</p><p className="mt-2 text-sm text-muted">Stories appear after the ingestion job runs; threat tags appear after classification. Nothing here is invented.</p></div>;
  return <ol className="card divide-y divide-[var(--line)] overflow-hidden">{rows.map((row)=>{
    const severity=maxSeverity(row);
    const {headline,publisher,viaAggregator}=splitHeadline(row.title,row.sourceName);
    const rawSummary=row.classification?.neutralSummary??row.summary;
    const summary=summaryEchoesHeadline(rawSummary,headline)?null:rawSummary;
    const domains=row.classification?.domains.map((domain)=>DOMAIN_LABELS[domain as NewsDomain]??domain)??[];
    return <li key={row.id} className={`relative px-5 py-5 md:px-7 ${severity>=3?"before:absolute before:inset-y-4 before:left-0 before:w-[3px] before:rounded-full before:bg-rust":""}`}>
      <article>
        <h3 className="max-w-3xl text-[18px] leading-snug font-medium tracking-[-.015em]"><a href={row.url} target="_blank" rel="noreferrer" className="hover:underline">{headline}</a></h3>
        <p className="meta mt-1.5">{publisher} · {relativeTime(row.publishedAt,now)}{domains.length?<> · {domains.join(", ")}</>:null}</p>
        {summary&&<p className="mt-2 line-clamp-2 max-w-3xl text-[15px] leading-6 text-muted">{summary}</p>}
        <ClassificationLine row={row}/>
        {row.classification?.status==="classified"&&row.classification.signals.length>0&&<details className="group mt-2 max-w-3xl">
          <summary className="meta cursor-pointer list-none hover:text-ink"><span aria-hidden className="mr-1.5 inline-block transition-transform group-open:rotate-90">›</span>Why it was tagged</summary>
          <ul className="mt-2 space-y-1 text-[14px] leading-6 text-muted">{row.classification.signals.map((signal)=><li key={signal.category}>{signal.rationale}</li>)}</ul>
          <p className="meta mt-2">Tagged by {row.classification.model} · feed: {row.sourceName}{viaAggregator?"":` (${SOURCE_KIND_LABELS[row.sourceKind]})`}</p>
        </details>}
      </article>
    </li>;
  })}</ol>;
}
