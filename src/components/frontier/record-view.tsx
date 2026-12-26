import Link from "next/link";
import type {CompiledRecord,HarmLevel} from "@/lib/schema";
import {diffRecords} from "@/lib/frontier/diff";
import {canonicalRows,citationFormats,readableDate,readableTimestamp,recordJsonLd,taxonomyLabel,versionPath} from "@/lib/frontier/presentation";
import {releasesContaining,versionsOf} from "@/lib/frontier/records";
import {eraSlug,taxonomyEntry} from "@/lib/frontier/taxonomy";
import {CanonicalDrawer} from "./canonical-drawer";
import {CitationPanel} from "./citation-panel";
import {JsonLd} from "./json-ld";
import {StatusBadge} from "./status-badge";

const HARM_AXES=[["physical","Physical"],["economic","Economic"],["legal_regulatory","Legal & regulatory"],["provenance_integrity","Provenance integrity"]] as const;
const HARM_STYLE:Record<HarmLevel,string>={none:"text-muted",limited:"text-ink",material:"text-ink font-medium",severe:"text-rust font-medium",unknown:"text-muted"};
const HARM_WORD:Record<HarmLevel,string>={none:"None",limited:"Limited",material:"Material",severe:"Severe",unknown:"Not assessed"};
/** Filled segments in the four-step harm scale. */
const HARM_STEPS:Record<HarmLevel,number>={none:0,limited:1,material:2,severe:3,unknown:0};

function Fact({label,children}:{label:string;children:React.ReactNode}){
  return <div className="py-3.5 first:pt-0 last:pb-0"><dt className="meta">{label}</dt><dd className="mt-1 text-[15px] leading-6">{children}</dd></div>;
}

export function RecordView({item,accessed,pinned}:{item:CompiledRecord;accessed:string;pinned:boolean}){
  const {record,digests}=item;
  const scenario=record.status==="scenario-2045";
  const versions=versionsOf(record.id);
  const previous=versions.find((entry)=>entry.record.revisions.version===record.revisions.version-1);
  const changes=previous?diffRecords(previous.record,record):[];
  const inReleases=releasesContaining(record.id);
  const isLatest=versions.at(-1)?.record.revisions.version===record.revisions.version;
  const tax=record.taxonomy.version;
  const term=(slug:string)=><Link key={slug} href={`/taxonomy/${tax}/${slug}`} className="pill pill-sm">{taxonomyLabel(tax,slug)}</Link>;
  const assessed=HARM_AXES.filter(([key])=>record.harms[key]!=="unknown");
  const unassessed=HARM_AXES.filter(([key])=>record.harms[key]==="unknown").map(([,label])=>label);
  const tierEntry=taxonomyEntry(tax,record.taxonomy.severity_tier);

  return <>
    <JsonLd data={recordJsonLd(item)}/>
    <header className={`card px-6 pt-10 pb-10 md:px-12 md:pt-14 ${record.status==="verified"?"status-wash-verified":scenario?"status-wash-scenario":""}`}>
      <nav aria-label="Breadcrumb" className="meta"><Link href="/records" className="hover:text-ink">Records</Link> <span aria-hidden>/</span> <span className="mono text-[12px]">{record.id}</span>{pinned&&<> <span aria-hidden>/</span> version {record.revisions.version}</>}</nav>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <StatusBadge status={record.status}/>
        <span className="meta">Version {record.revisions.version}{isLatest?" · latest":" · superseded"}</span>
      </div>
      <h1 className="display mt-5 max-w-4xl text-[clamp(2rem,4.2vw,3.4rem)]">{record.title}</h1>
      <p className="mt-6 max-w-3xl text-lg leading-8 text-pretty text-muted">{record.summary}</p>
      {scenario&&<p className="mt-6 max-w-3xl rounded-control px-4 py-3 text-sm leading-6 shadow-[inset_0_0_0_1px_var(--scenario)]"><span className="font-medium text-scenario">Scenario modelling.</span> <span className="text-muted">Nothing in this record has happened. Its sources are present-day signposts, not evidence of the event.</span></p>}
      {!isLatest&&<p className="mt-4 text-sm text-muted">A newer version exists: <Link className="text-link text-ink" href={`/records/${record.id}`}>see the latest</Link>.</p>}
    </header>

    <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="grid gap-3">
        <section className="card p-6 md:p-8" aria-labelledby="harms">
          <h2 id="harms" className="section-title">{scenario?"Modelled exposure":"Impact"}</h2>
          <p className="mt-3 max-w-2xl text-[15px] leading-7">{record.harms.basis}</p>
          {assessed.length>0&&<table className="mt-5 w-full text-[15px]"><caption className="sr-only">{scenario?"Modelled exposure by harm axis":"Harm level by axis"}</caption>
            <tbody>{assessed.map(([key,label])=>{const level=record.harms[key];return <tr key={key} className="border-t hairline">
              <th scope="row" className="py-3 text-left font-normal">{label}</th>
              <td className="py-3"><span className="flex items-center justify-end gap-3">
                <span aria-hidden className="flex gap-1">{[1,2,3].map((step)=><span key={step} className={`h-1.5 w-5 rounded-full ${step<=HARM_STEPS[level]?(level==="severe"?"bg-rust":"bg-ink"):"bg-[var(--line)]"}`}/>)}</span>
                <span className={`w-20 text-right ${HARM_STYLE[level]}`}>{HARM_WORD[level]}</span>
              </span></td>
            </tr>;})}</tbody>
          </table>}
          {unassessed.length>0&&<p className="meta mt-4">Not assessed: {unassessed.join(", ")}.</p>}
        </section>

        <section className="card p-6 md:p-8" aria-labelledby="evidence">
          <h2 id="evidence" className="section-title">{scenario?"Present-day signposts":"Sources"}</h2>
          <ol className="mt-2 divide-y divide-[var(--line)]">
            {record.evidence.map((source)=><li key={source.uri} className="py-4">
              <a href={source.uri} rel="noreferrer" target="_blank" className="block text-[16px] font-medium leading-snug hover:underline">{source.title} <span aria-hidden className="text-muted">↗</span></a>
              <p className="meta mt-1.5">{source.publisher} · <span className="capitalize">{source.type}</span>{source.published_at?<> · {readableDate(source.published_at)}</>:null}</p>
              <p className="meta mt-0.5">Retrieved {readableTimestamp(source.retrieved_at)}{source.content_hash?<> · <span className="mono text-[12px]" title={`sha256 ${source.content_hash}`}>sha256 {source.content_hash.slice(0,12)}…</span></>:" · page hash not captured"}</p>
            </li>)}
          </ol>
          <p className="meta mt-3 border-t hairline pt-4 !text-[12px]">Hashes cover the page exactly as Frontier Drift retrieved it. Pages are not republished; compare against an archived copy from the same time.</p>
        </section>
      </div>

      <aside className="card p-6 md:p-7 lg:sticky lg:top-24" aria-labelledby="facts">
        <h2 id="facts" className="section-title">At a glance</h2>
        <dl className="mt-4 divide-y divide-[var(--line)]">
          <Fact label={scenario?"Scenario horizon":"When"}>{readableDate(record.occurred_at)}{record.occurred_at_note&&<span className="meta mt-1 block">{record.occurred_at_note}</span>}</Fact>
          <Fact label="System">{record.system.identifier}<span className="meta mt-1 block"><Link className="text-link hover:text-ink" href={`/taxonomy/${tax}/${record.system.class}`}>{taxonomyLabel(tax,record.system.class)}</Link></span></Fact>
          <Fact label="Severity"><Link className="text-link" href={`/taxonomy/${tax}/${record.taxonomy.severity_tier}`}>{taxonomyLabel(tax,record.taxonomy.severity_tier)}</Link>{tierEntry&&<span className="meta mt-1 block">{tierEntry.definition}</span>}</Fact>
          <Fact label="What went wrong"><span className="mt-1 flex flex-wrap gap-1.5">{record.taxonomy.modes.map(term)}</span></Fact>
          <Fact label="Where harm landed"><span className="mt-1 flex flex-wrap gap-1.5">{record.taxonomy.domains.map(term)}</span></Fact>
          <Fact label="Era"><Link className="text-link" href={`/taxonomy/${tax}/${eraSlug(record.taxonomy.era_tag)}`}>{taxonomyLabel(tax,eraSlug(record.taxonomy.era_tag))}</Link></Fact>
        </dl>
      </aside>
    </div>

    <h2 className="h-section px-1 pt-10 pb-2">Cite and verify</h2>
    <CitationPanel formats={citationFormats(item,accessed)}/>
    <CanonicalDrawer rows={canonicalRows(item)}/>

    <section className="card p-6 md:p-7" aria-labelledby="revisions">
      <h2 id="revisions" className="section-title">Version history</h2>
      <ol className="mt-4 divide-y divide-[var(--line)] text-[15px]">
        {versions.map((entry)=>{const v=entry.record.revisions.version;const current=v===record.revisions.version;return <li key={v} className="flex flex-wrap items-baseline gap-x-3 py-2.5">
          <Link href={versionPath(record.id,v)} aria-current={current?"page":undefined} className={current?"font-medium":"text-link text-muted hover:text-ink"}>Version {v}</Link>
          <span className="meta">{readableDate(entry.record.revisions.recorded_at.slice(0,10))}</span>
          <span className="w-full text-muted sm:w-auto">{entry.record.revisions.change_note}</span>
        </li>;})}
      </ol>
      <p className="meta mt-4">{inReleases.length?<>Included in frozen release{inReleases.length>1?"s":""} {inReleases.map((release,index)=><span key={release.quarter}>{index?", ":""}<Link className="text-link text-ink" href={`/releases/${release.quarter}`}>{release.quarter}</Link></span>)}.</>:"Not yet in a frozen release."}</p>
      <details className="group mt-4 border-t hairline pt-4">
        <summary className="meta cursor-pointer list-none hover:text-ink"><span aria-hidden className="mono mr-2 inline-block transition-transform group-open:rotate-90">›</span>Technical details</summary>
        <p className="mono mt-3 text-[12px] leading-5 text-muted">concept {record.revisions.canonical_concept_id} · supersedes {record.revisions.supersedes??"nothing"} · superseded by {record.revisions.superseded_by??"nothing"} · {digests.bytes} bytes</p>
        {previous&&<div className="mt-3"><p className="meta">Fields changed since version {previous.record.revisions.version}</p>
          {changes.length?<ul className="mono mt-2 space-y-1 text-[12px] text-muted">{changes.map((change)=><li key={change.path}><span className="text-ink">{change.path}</span>: {JSON.stringify(change.before)} → {JSON.stringify(change.after)}</li>)}</ul>:<p className="meta mt-1">No content fields changed.</p>}
        </div>}
      </details>
    </section>
  </>;
}
