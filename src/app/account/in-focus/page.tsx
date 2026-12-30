import type {Metadata} from "next";
import Link from "next/link";
import {notFound} from "next/navigation";
import {AppShell} from "@/components/layout/app-shell";
import {PageHero} from "@/components/layout/page-hero";
import {currentAdmin} from "@/lib/account/admin";
import {listDrafts,type DraftRow} from "@/lib/data/repositories/spotlight-drafts";
import {spotlightHref} from "@/lib/news/spotlight";
import {spotlightDraftsEnabled} from "@/lib/news/spotlight-store";
import {CATEGORY_DEFINITIONS} from "@/lib/threat/taxonomy";
import {approveDraft,rejectDraft,reopenDraft} from "./actions";

export const metadata:Metadata={title:"In focus drafts",robots:{index:false,follow:false}};
export const dynamic="force-dynamic";

const REJECT_REASONS=["Not significant enough","A claim is wrong or overstated","A source does not say this","Already covered","Too early: wait for more reporting"];
const shortDate=(iso:string)=>new Date(`${iso.slice(0,10)}T12:00:00Z`).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"});

function Draft({row}:{row:DraftRow}){
  const draft=row.draft!;
  const label=draft.category?CATEGORY_DEFINITIONS[draft.category].label:draft.topic;
  return <li className="py-6 first:pt-2">
    <p className="meta">{label} · drafted {shortDate(row.runDate)} · {row.model}</p>
    <h3 className="mt-1.5 text-[19px] leading-snug font-medium">{draft.title}</h3>
    <p className="mt-2 max-w-3xl text-sm leading-6">{draft.lede}</p>
    <ul className="mt-4 divide-y divide-[var(--line)] border-y hairline">
      {draft.claims.map((claim)=><li key={claim.text} className="grid gap-1.5 py-3 sm:grid-cols-[6.5rem_1fr] sm:gap-4">
        <span className={`mono text-[11px] uppercase tracking-wider ${claim.status==="unverified"?"text-rust":"text-muted"}`}>{claim.status}</span>
        <div><p className="text-sm leading-6">{claim.text}</p>
          <p className="meta mt-1 flex flex-wrap gap-x-3 gap-y-1">{claim.sources.map((s)=><a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">{s.name}, {shortDate(s.publishedAt)}{s.primary?" (primary)":""}</a>)}</p></div>
      </li>)}
    </ul>
    {draft.notes.length>0&&<div className="mt-3"><p className="meta">What the checks changed</p><ul className="mt-1 list-disc space-y-0.5 pl-5 text-[13px] text-muted">{draft.notes.map((n)=><li key={n}>{n}</li>)}</ul></div>}
    {draft.leftOut&&<p className="meta mt-2">Left out: {draft.leftOut}</p>}
    <p className="meta mt-2">Finds coverage by: {draft.coverageTerms.join(", ")} · coverage since {shortDate(draft.since)}</p>
    {row.status==="pending"?<div className="mt-4 flex flex-wrap items-center gap-2">
      <form action={approveDraft}><input type="hidden" name="id" value={row.id}/><button className="pill pill-sm pill-active">Approve and publish</button></form>
      <form action={rejectDraft} className="flex items-center gap-2"><input type="hidden" name="id" value={row.id}/>
        <select name="reason" aria-label="Reason for rejecting" className="pill pill-sm bg-transparent">{REJECT_REASONS.map((r)=><option key={r}>{r}</option>)}</select>
        <button className="pill pill-sm">Reject</button>
      </form>
    </div>:<div className="mt-4 flex flex-wrap items-center gap-3">
      <span className="meta">{row.status==="approved"?"Published":"Rejected"} {row.decidedAt?shortDate(row.decidedAt):""}{row.reason?`: ${row.reason}`:""}</span>
      {row.status==="approved"&&row.slug&&<Link href={spotlightHref(row.slug)} className="text-link text-sm">View on the site →</Link>}
      <form action={reopenDraft}><input type="hidden" name="id" value={row.id}/><button className="pill pill-sm">{row.status==="approved"?"Unpublish":"Back to the queue"}</button></form>
    </div>}
  </li>;
}

// Private: anyone who is not a signed-in editor (see src/lib/account/admin.ts) gets the site's 404 page.
export default async function InFocusDraftsPage(){
  if(!(await currentAdmin()))notFound();
  const enabled=spotlightDraftsEnabled();
  const rows=enabled?await listDrafts().catch(()=>null):[];
  const pending=rows?.filter((r)=>r.status==="pending")??[];
  const decided=rows?.filter((r)=>r.status==="approved"||r.status==="rejected")??[];
  const dropped=rows?.filter((r)=>r.status==="dropped")??[];
  return <AppShell active="account">
    <PageHero tone="teal" eyebrow="Account · Editors" title="In focus drafts"
      lede={<p>Each morning the site picks the day&rsquo;s most-covered AI stories, has Claude research the few that matter with web search, and drafts an &ldquo;In focus&rdquo; panel. The code then checks every claim: a source must be a page Claude actually opened, and a &ldquo;reported&rdquo; claim needs a primary source or two publishers. Nothing here is on the site until you approve it.</p>}/>
    {!enabled&&<p className="card p-6 text-sm text-muted">The daily drafts are switched off. They start once SPOTLIGHT_DRAFTS_ENABLED=1 is set on Vercel and the spotlight_drafts table exists.</p>}
    {rows===null&&<p className="card p-6 text-sm text-muted">Drafts could not be loaded right now.</p>}
    {enabled&&rows&&<>
      <section className="card p-6 md:p-8" aria-labelledby="queue">
        <div className="flex items-baseline justify-between gap-4"><h2 id="queue" className="eyebrow">Waiting for a decision</h2><span className="meta">{pending.length}</span></div>
        {pending.length===0?<p className="mt-4 text-muted">Nothing waiting. The drafts run once a day, after the news is fetched and scored.</p>
          :<ul className="mt-4 divide-y divide-[var(--line)]">{pending.map((row)=><Draft key={row.id} row={row}/>)}</ul>}
      </section>
      {decided.length>0&&<section className="card mt-2 p-6 md:p-8" aria-labelledby="decided">
        <h2 id="decided" className="eyebrow">Decided in the last two weeks</h2>
        <ul className="mt-4 divide-y divide-[var(--line)]">{decided.map((row)=><Draft key={row.id} row={row}/>)}</ul>
      </section>}
      {dropped.length>0&&<section className="card mt-2 p-6 md:p-8" aria-labelledby="dropped">
        <h2 id="dropped" className="eyebrow">Considered and dropped</h2>
        <ul className="mt-3 divide-y divide-[var(--line)]">{dropped.map((row)=><li key={row.id} className="py-3"><p className="text-sm">{row.title}</p><p className="meta mt-1">{shortDate(row.runDate)} · {row.reason}</p></li>)}</ul>
      </section>}
    </>}
  </AppShell>;
}
