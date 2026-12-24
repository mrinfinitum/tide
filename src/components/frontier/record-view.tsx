import Link from "next/link";
import type {CompiledRecord,HarmLevel} from "@/lib/schema";
import {diffRecords} from "@/lib/frontier/diff";
import {canonicalRows,citationFormats,recordJsonLd,versionPath} from "@/lib/frontier/presentation";
import {releasesContaining,versionsOf} from "@/lib/frontier/records";
import {eraSlug} from "@/lib/frontier/taxonomy";
import {CanonicalDrawer} from "./canonical-drawer";
import {CitationPanel} from "./citation-panel";
import {JsonLd} from "./json-ld";
import {StatusBadge} from "./status-badge";

const HARM_AXES=[["physical","Physical"],["economic","Economic"],["legal_regulatory","Legal & regulatory"],["provenance_integrity","Provenance integrity"]] as const;
const HARM_STYLE:Record<HarmLevel,string>={none:"text-muted",limited:"text-ink",material:"text-ink font-medium",severe:"text-rust font-medium",unknown:"text-muted italic"};

export function RecordView({item,accessed,pinned}:{item:CompiledRecord;accessed:string;pinned:boolean}){
  const {record,digests}=item;
  const scenario=record.status==="scenario-2045";
  const versions=versionsOf(record.id);
  const previous=versions.find((entry)=>entry.record.revisions.version===record.revisions.version-1);
  const changes=previous?diffRecords(previous.record,record):[];
  const inReleases=releasesContaining(record.id);
  const isLatest=versions.at(-1)?.record.revisions.version===record.revisions.version;
  const chip=(href:string,label:string)=><Link key={href} href={href} className="pill !py-1 !text-[12px] text-muted hover:text-ink">{label}</Link>;

  return <>
    <JsonLd data={recordJsonLd(item)}/>
    <header className="border-b hairline px-1 pt-10 pb-10 md:pt-16">
      <nav aria-label="Breadcrumb" className="mono text-[12px] text-muted"><Link href="/records" className="hover:text-ink">Records</Link> / {record.id}{pinned&&<> / v{record.revisions.version}</>}</nav>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <StatusBadge status={record.status}/>
        <span className="mono text-[12px] text-muted">{record.id} · v{record.revisions.version}{isLatest?" · latest":" · superseded"}</span>
      </div>
      <h1 className="display mt-5 max-w-4xl text-[clamp(2rem,4.2vw,3.6rem)]">{record.title}</h1>
      <p className="mt-6 max-w-3xl text-lg leading-8 text-muted">{record.summary}</p>
      {scenario&&<p className="mt-6 max-w-3xl rounded-lg px-4 py-3 text-sm leading-6 shadow-[inset_0_0_0_1px_var(--scenario)]"><span className="font-medium text-scenario">Scenario modelling.</span> <span className="text-muted">Nothing in this record has happened. Its sources are present-day signposts, not evidence of the event.</span></p>}
      {!isLatest&&<p className="mt-4 text-sm text-muted">A newer version exists: <Link className="text-link text-ink" href={`/records/${record.id}`}>see the latest</Link>.</p>}
    </header>

    <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr]">
      <section className="card p-5 md:p-7" aria-labelledby="facts">
        <h2 id="facts" className="eyebrow">Record</h2>
        <dl className="mt-4 grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
          <div><dt className="text-muted">{scenario?"Scenario horizon":"Occurred"}</dt><dd className="mono mt-1">{record.occurred_at}</dd>{record.occurred_at_note&&<dd className="mt-1 text-[13px] leading-5 text-muted">{record.occurred_at_note}</dd>}</div>
          <div><dt className="text-muted">System</dt><dd className="mt-1">{record.system.identifier}</dd><dd className="mono mt-1 text-[12px] text-muted">{record.system.identifier_type} · <Link className="hover:text-ink" href={`/taxonomy/${record.taxonomy.version}/${record.system.class}`}>{record.system.class}</Link></dd></div>
          <div><dt className="text-muted">Severity tier</dt><dd className="mt-1">{chip(`/taxonomy/${record.taxonomy.version}/${record.taxonomy.severity_tier}`,record.taxonomy.severity_tier)}</dd></div>
          <div><dt className="text-muted">Era</dt><dd className="mt-1">{chip(`/taxonomy/${record.taxonomy.version}/${eraSlug(record.taxonomy.era_tag)}`,record.taxonomy.era_tag)}</dd></div>
          <div className="sm:col-span-2"><dt className="text-muted">Failure modes</dt><dd className="mt-2 flex flex-wrap gap-1.5">{record.taxonomy.modes.map((mode)=>chip(`/taxonomy/${record.taxonomy.version}/${mode}`,mode))}</dd></div>
          <div className="sm:col-span-2"><dt className="text-muted">Domains</dt><dd className="mt-2 flex flex-wrap gap-1.5">{record.taxonomy.domains.map((domain)=>chip(`/taxonomy/${record.taxonomy.version}/${domain}`,domain))}</dd></div>
        </dl>
      </section>
      <section className="card p-5 md:p-7" aria-labelledby="harms">
        <h2 id="harms" className="eyebrow">{scenario?"Modelled exposure":"Harms"}</h2>
        <table className="mt-4 w-full text-sm"><caption className="sr-only">{scenario?"Modelled exposure by harm axis":"Harm level by axis"}</caption>
          <tbody>{HARM_AXES.map(([key,label])=><tr key={key} className="border-b hairline last:border-0"><th scope="row" className="py-2.5 text-left font-normal text-muted">{label}</th><td className={`mono py-2.5 text-right text-[13px] ${HARM_STYLE[record.harms[key]]}`}>{record.harms[key]}</td></tr>)}</tbody>
        </table>
        <p className="mt-4 text-[13px] leading-6 text-muted">{record.harms.basis}</p>
      </section>
    </div>

    <section className="card p-5 md:p-7" aria-labelledby="evidence">
      <h2 id="evidence" className="eyebrow">{scenario?"Present-day signposts":"Evidence"}</h2>
      <ol className="mt-4 divide-y divide-[var(--line)]">
        {record.evidence.map((source)=><li key={source.uri} className="grid gap-2 py-4 md:grid-cols-[1fr_auto] md:gap-6">
          <div className="min-w-0">
            <p className="mono text-[11px] uppercase tracking-[.06em] text-muted">{source.type} · {source.publisher}{source.published_at?` · ${source.published_at}`:""}</p>
            <a href={source.uri} rel="noreferrer" target="_blank" className="mt-1 block leading-snug hover:underline">{source.title} ↗</a>
          </div>
          <div className="mono text-[11px] leading-5 text-muted md:text-right">
            <p>retrieved {source.retrieved_at.replace("T"," ").replace("Z"," UTC")}</p>
            <p className="break-all" title={source.content_hash??undefined}>{source.content_hash?`sha256 ${source.content_hash.slice(0,16)}…`:"not captured"}</p>
          </div>
        </li>)}
      </ol>
      <p className="mt-2 text-[12px] leading-5 text-muted">Hashes cover the HTTP response body as Frontier Drift retrieved it. Pages are not republished; compare against an archived copy from the same time.</p>
    </section>

    <CanonicalDrawer rows={canonicalRows(item)}/>
    <CitationPanel formats={citationFormats(item,accessed)}/>

    <section className="card p-5 md:p-7" aria-labelledby="revisions">
      <h2 id="revisions" className="eyebrow">Revisions</h2>
      <ol className="mt-4 space-y-2 text-sm">
        {versions.map((entry)=><li key={entry.record.revisions.version} className="flex flex-wrap items-baseline gap-x-3">
          <Link href={versionPath(record.id,entry.record.revisions.version)} className={`mono text-[13px] ${entry.record.revisions.version===record.revisions.version?"text-ink":"text-muted hover:text-ink"}`}>v{entry.record.revisions.version}</Link>
          <span className="mono text-[12px] text-muted">{entry.record.revisions.recorded_at.slice(0,10)}</span>
          <span className="text-muted">{entry.record.revisions.change_note}</span>
        </li>)}
      </ol>
      <p className="mono mt-4 text-[12px] leading-5 text-muted">concept {record.revisions.canonical_concept_id} · supersedes {record.revisions.supersedes??"nothing"} · superseded by {record.revisions.superseded_by??"nothing"} · bytes {digests.bytes}</p>
      {previous&&<div className="mt-5"><p className="eyebrow">Changed since v{previous.record.revisions.version}</p>
        {changes.length?<ul className="mono mt-2 space-y-1 text-[12px] text-muted">{changes.map((change)=><li key={change.path}><span className="text-ink">{change.path}</span>: {JSON.stringify(change.before)} → {JSON.stringify(change.after)}</li>)}</ul>:<p className="mt-2 text-sm text-muted">No content fields changed.</p>}
      </div>}
      <p className="mt-5 text-[13px] text-muted">{inReleases.length?<>In frozen release{inReleases.length>1?"s":""} {inReleases.map((release,index)=><span key={release.quarter}>{index?", ":""}<Link className="text-link text-ink" href={`/releases/${release.quarter}`}>{release.quarter}</Link></span>)}.</>:"Not yet in a frozen release."}</p>
    </section>
  </>;
}
