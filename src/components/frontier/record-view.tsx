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
import {RecordSeal} from "./record-seal";
import {HARM_WORD,recordSeal} from "@/lib/frontier/record-seal";

const HARM_STYLE:Record<HarmLevel,string>={none:"text-muted",limited:"text-ink",material:"text-ink",severe:"text-rust",unknown:"text-muted"};
// The header is always a dark panel: the status colors take their dark-theme values there in both themes.
const HERO_TONE={verified:"glow-teal",scenario:"glow-amber",muted:"glow-blue"} as const;
const pad2=(n:number)=>String(n).padStart(2,"0");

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
  const seal=recordSeal(record,digests.sha256);
  const unassessed=seal.axes.filter((axis)=>!axis.assessed).map((axis)=>axis.label);
  const tierEntry=taxonomyEntry(tax,record.taxonomy.severity_tier);
  const tierName=taxonomyLabel(tax,record.taxonomy.severity_tier).replace(/^T\d\s*·\s*/,"");
  const tone=record.status==="verified"?"verified":scenario?"scenario":"muted";

  return <>
    <JsonLd data={recordJsonLd(item)}/>
    <header className={`glow-panel glow-soft hero-frame ${HERO_TONE[tone]} grid items-center gap-10 rounded-panel px-6 py-10 [--rust:#ff6b7d] [--scenario:#f2b33d] [--verified:#3ddbc4] md:px-10 md:py-12 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,.7fr)] lg:gap-14`}>
      <div className="min-w-0">
        <nav aria-label="Breadcrumb" className="eyebrow !text-inverse-muted"><Link href="/records" className="hover:text-white">Records</Link> <span aria-hidden>/</span> <span className="mono">{record.id}</span>{pinned&&<> <span aria-hidden>/</span> version {record.revisions.version}</>}</nav>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <StatusBadge status={record.status}/>
          <span className="meta !text-inverse-muted">Version {record.revisions.version}{isLatest?" · latest":" · superseded"}</span>
        </div>
        <h1 className="display mt-5 max-w-4xl text-balance text-[clamp(2rem,3.9vw,3.3rem)] leading-[1.04]">{record.title}</h1>
        <p className="mt-5 max-w-3xl text-[17px] leading-7 text-pretty text-inverse-muted">{record.summary}</p>
        {scenario&&<p className="mt-6 max-w-3xl rounded-control px-4 py-3 text-sm leading-6 shadow-[inset_0_0_0_1px_var(--scenario)]"><span className="font-medium text-scenario">Scenario modeling.</span> <span className="text-inverse-muted">Nothing in this record has happened. Its sources are present-day signposts, not evidence of the event.</span></p>}
        {!isLatest&&<p className="mt-4 text-sm text-inverse-muted">A newer version exists: <Link className="text-link text-white" href={`/records/${record.id}`}>see the latest</Link>.</p>}
        {/* Like the page hero's readout: label-and-value rows on phones, ruled columns on a shared baseline from sm up. */}
        <dl className="mt-8 max-w-2xl border-t border-white/10 sm:grid sm:grid-cols-3 sm:grid-rows-[auto_auto] sm:gap-x-5 sm:pt-6">
          {[[scenario?"Horizon":"Occurred",readableDate(record.occurred_at)],[scenario?"Signposts":"Sources",String(record.evidence.length)],["System",record.system.identifier]].map(([label,value])=><div key={label} className="flex items-baseline justify-between gap-6 border-b border-white/[.07] py-3 last:border-b-0 sm:row-span-2 sm:grid sm:grid-rows-subgrid sm:gap-y-2.5 sm:border-b-0 sm:border-l sm:border-white/[.12] sm:py-0 sm:pl-4">
            <dt className="eyebrow !text-inverse-muted sm:order-2 sm:self-start">{label}</dt>
            <dd className="number min-w-0 text-right text-[19px] leading-tight text-balance sm:order-1 sm:self-end sm:text-left sm:text-[clamp(1.1rem,1.7vw,1.45rem)]">{value}</dd>
          </div>)}
        </dl>
      </div>
      <figure className="mx-auto w-full max-w-[22rem] min-w-0 lg:max-w-none">
        <RecordSeal seal={seal} tierName={tierName} tone={tone}/>
        <figcaption className="mono mt-3 text-center text-[11px] leading-5 text-inverse-muted">Outer ring: this version&apos;s sha256, <span className="text-white/80">{digests.sha256.slice(0,8)}…</span>, a tick per digit. Inner: recorded harm by axis. Centre: severity tier.</figcaption>
      </figure>
    </header>

    <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="grid gap-3">
        <section className="card p-6 md:p-8" aria-labelledby="harms">
          <h2 id="harms" className="section-title">{scenario?"Modeled exposure":"Impact"}</h2>
          <p className="mt-3 max-w-2xl text-[15px] leading-7">{record.harms.basis}</p>
          <ul className="mt-6 grid gap-2 sm:grid-cols-2 xl:grid-cols-4" aria-label={scenario?"Modeled exposure by harm axis":"Harm level by axis"}>
            {seal.axes.map((axis)=><li key={axis.key} className={`flex flex-col justify-between gap-5 rounded-inner p-4 ${axis.assessed?"bg-raised":"shadow-[inset_0_0_0_1px_var(--line)] [background:repeating-linear-gradient(135deg,transparent_0_6px,color-mix(in_srgb,var(--line)_45%,transparent)_6px_7px)]"}`}>
              <span className="meta">{axis.label}</span>
              <span>
                <span className={`block text-[20px] leading-none tracking-[-.01em] ${HARM_STYLE[axis.level]}`}>{HARM_WORD[axis.level]}</span>
                <span aria-hidden className={`mt-3 flex gap-1 ${axis.assessed?"":"invisible"}`}>{[1,2,3].map((step)=><span key={step} className={`h-1.5 flex-1 rounded-full ${step<=axis.steps?(axis.level==="severe"?"bg-rust":"bg-ink"):"bg-[var(--line)]"}`}/>)}</span>
              </span>
            </li>)}
          </ul>
          {unassessed.length>0&&<p className="meta mt-4">Not assessed: {unassessed.join(", ")}. The record makes no claim either way.</p>}
        </section>

        <section className="card p-6 md:p-8" aria-labelledby="evidence">
          <h2 id="evidence" className="section-title">{scenario?"Present-day signposts":"Sources"}</h2>
          <ol className={`mt-5 grid gap-2 ${record.evidence.length>1?"md:grid-cols-2":""}`}>
            {record.evidence.map((source,index)=><li key={source.uri} className="flex">
              <a href={source.uri} rel="noreferrer" target="_blank" className="no-ext group flex w-full flex-col gap-5 rounded-inner bg-raised p-5 transition-shadow hover:shadow-[inset_0_0_0_1px_var(--line)]">
                <span className="flex items-center justify-between gap-3">
                  <span className="mono text-[12px] text-muted">{pad2(index+1)}</span>
                  <span className="tag capitalize">{source.type.replace(/-/g," ")}</span>
                </span>
                <span className="block text-[16px] font-medium leading-snug text-pretty group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">{source.title}<span aria-hidden className="ext-icon"/></span>
                <span className="mt-auto block space-y-1">
                  <span className="flex items-center gap-2 text-[13px]"><span aria-hidden className="grid size-5 shrink-0 place-items-center rounded-full bg-[var(--surface)] text-[10px] font-semibold shadow-[inset_0_0_0_1px_var(--line)]">{source.publisher.trim().charAt(0).toUpperCase()}</span><span className="font-medium">{source.publisher}</span>{source.published_at&&<span className="text-muted">· {readableDate(source.published_at)}</span>}</span>
                  <span className="meta block">Retrieved {readableTimestamp(source.retrieved_at)}</span>
                  <span className="meta block">{source.content_hash?<span className="mono text-[12px]" title={`sha256 ${source.content_hash}`}>sha256 {source.content_hash.slice(0,16)}…</span>:"Page hash not captured"}</span>
                </span>
              </a>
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
      <ol className="mt-5 text-[15px]">
        {versions.map((entry,index)=>{const v=entry.record.revisions.version;const current=v===record.revisions.version;return <li key={v} className="relative grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-3 pb-5 last:pb-0">
          {index<versions.length-1&&<span aria-hidden className="absolute top-4 bottom-0 left-[.55rem] w-px bg-[var(--line)]"/>}
          <span aria-hidden className={`relative mt-1.5 size-3 rounded-full ${current?"bg-ink shadow-[0_0_0_4px_color-mix(in_srgb,var(--ink)_14%,transparent)]":"bg-[var(--surface)] shadow-[inset_0_0_0_1.5px_var(--muted)]"}`}/>
          <span className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
            <Link href={versionPath(record.id,v)} aria-current={current?"page":undefined} className={current?"font-medium":"text-link text-muted hover:text-ink"}>Version {v}</Link>
            <span className="meta">{readableDate(entry.record.revisions.recorded_at.slice(0,10))}</span>
            <span className="w-full text-muted">{entry.record.revisions.change_note}</span>
          </span>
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
