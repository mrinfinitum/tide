import Link from "next/link";
import type {NewsDeskRow} from "@/lib/data/repositories/news";
import {deskQuery,maxSeverity,type DeskFilters} from "@/lib/threat/news-desk";
import {CATEGORY_DEFINITIONS,DOMAIN_LABELS,NEWS_DOMAINS,SEVERITY_LABELS,SOURCE_KIND_LABELS,STAGE_LABELS,THREAT_CATEGORIES,isThreatCategory,type NewsDomain} from "@/lib/threat/taxonomy";
import {relativeTime,severityClass} from "@/components/threat/format";

function Chip({href,active,children}:{href:string;active:boolean;children:React.ReactNode}){
  return <Link href={`/news${href}`} className={`eyebrow whitespace-nowrap border px-3 py-1.5 transition-colors ${active?"border-ink bg-ink !text-paper":"hairline hover:text-ink"}`}>{children}</Link>;
}

export function NewsFilters({filters}:{filters:DeskFilters}){
  return <div className="flex flex-col gap-4">
    <div className="flex flex-wrap gap-2"><Chip href={deskQuery(filters,{view:"threats"})} active={filters.view==="threats"}>Threat stories</Chip><Chip href={deskQuery(filters,{view:"all"})} active={filters.view==="all"}>All stories</Chip></div>
    <div className="flex flex-wrap gap-2"><Chip href={deskQuery(filters,{category:null})} active={!filters.category}>All threats</Chip>{THREAT_CATEGORIES.map((category)=><Chip key={category} href={deskQuery(filters,{category})} active={filters.category===category}>{CATEGORY_DEFINITIONS[category].short}</Chip>)}</div>
    <div className="flex flex-wrap gap-2"><Chip href={deskQuery(filters,{domain:null})} active={!filters.domain}>All domains</Chip>{NEWS_DOMAINS.filter((domain)=>domain!=="other").map((domain)=><Chip key={domain} href={deskQuery(filters,{domain})} active={filters.domain===domain}>{DOMAIN_LABELS[domain]}</Chip>)}</div>
  </div>;
}

function ClassificationLine({row}:{row:NewsDeskRow}){
  const classification=row.classification;
  if(!classification)return <p className="eyebrow mt-3">Awaiting classification</p>;
  if(classification.status==="refused")return <p className="eyebrow mt-3">Not classified · the model declined this story</p>;
  if(!classification.relevant)return <p className="eyebrow mt-3">Not a threat signal</p>;
  return <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">{classification.signals.filter((signal)=>isThreatCategory(signal.category)).map((signal)=><p key={signal.category} className="eyebrow"><span className="text-ink">{CATEGORY_DEFINITIONS[signal.category].short}</span> · <span className={severityClass(signal.severity)}>{SEVERITY_LABELS[Math.min(4,Math.max(0,signal.severity))]}</span></p>)}{classification.stage&&<p className="eyebrow">{STAGE_LABELS[classification.stage]}</p>}</div>;
}

export function NewsDeskList({rows,now}:{rows:readonly NewsDeskRow[];now:number}){
  if(rows.length===0)return <div className="border-y hairline bg-surface px-5 py-10"><p className="font-medium">No stories match these filters yet.</p><p className="mt-2 text-sm text-muted">Stories appear after the ingestion job runs; threat tags appear after classification. Nothing here is invented.</p></div>;
  return <div className="border-t hairline">{rows.map((row)=>{
    const severity=maxSeverity(row);
    const summary=row.classification?.neutralSummary??row.summary;
    return <article key={row.id} className={`grid gap-4 border-b hairline py-6 md:grid-cols-[7rem_1fr] ${severity>=3?"signal-negative-row md:px-4":""}`}>
      <div><p className="eyebrow">{relativeTime(row.publishedAt,now)}</p><p className="eyebrow mt-1 text-line">{SOURCE_KIND_LABELS[row.sourceKind]}</p></div>
      <div>
        <p className="eyebrow">{row.sourceName}{row.classification?.domains.length?` · ${row.classification.domains.map((domain)=>DOMAIN_LABELS[domain as NewsDomain]??domain).join(", ")}`:""}</p>
        <h3 className="mt-2 text-xl font-medium leading-snug tracking-[-.025em]"><a href={row.url} target="_blank" rel="noreferrer" className="hover:text-sea">{row.title} ↗</a></h3>
        {summary&&<p className="mt-2 line-clamp-3 max-w-3xl text-sm leading-6 text-muted">{summary}</p>}
        <ClassificationLine row={row}/>
        {row.classification?.status==="classified"&&row.classification.signals.length>0&&<details className="mt-3 text-sm text-muted"><summary className="eyebrow cursor-pointer hover:text-ink">Why</summary><ul className="mt-2 space-y-1">{row.classification.signals.map((signal)=><li key={signal.category}>{signal.rationale}</li>)}</ul><p className="eyebrow mt-2">Tagged by {row.classification.model}</p></details>}
      </div>
    </article>;
  })}</div>;
}
