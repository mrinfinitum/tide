import type {Metadata} from "next";
import {notFound} from "next/navigation";
import {AppShell} from "@/components/layout/app-shell";
import {PageHero} from "@/components/layout/page-hero";
import {currentAdmin} from "@/lib/account/admin";
import {listSignalApprovals,listSignalSuggestions} from "@/lib/data/repositories/scout";
import {SIGNALS} from "@/lib/frontier/forecasts";
import {signalKey} from "@/lib/frontier/forecast-scout";
import {approve,dismiss,undoApproval} from "./actions";

export const metadata:Metadata={title:"Forecast suggestions",robots:{index:false,follow:false}};
export const dynamic="force-dynamic";

const DISMISS_REASONS=["Not a forecast signal","Commentary or market news","Duplicate of a signal","Weak or unreliable source"];

// Private: anyone who is not a signed-in editor (see src/lib/account/admin.ts) gets the site's 404 page.
export default async function SuggestionsPage(){
  if(!(await currentAdmin()))notFound();
  const [suggestions,approvals]=await Promise.all([listSignalSuggestions(),listSignalApprovals()]);
  const added=new Set(SIGNALS.map((s)=>signalKey(s.uri)));
  const waiting=approvals.filter((a)=>!added.has(a.key));
  return <AppShell active="account">
    <PageHero tone="teal" eyebrow="Account · Editors" title="Forecast suggestions"
      lede={<p>Stories the scout found this fortnight that could become signals on the Horizon page. Nothing here is on the site. Approving queues a story; it is added only after its source has been read, fetched and hashed.</p>}/>
    <section className="card p-6 md:p-8" aria-labelledby="queue">
      <div className="flex items-baseline justify-between gap-4"><h2 id="queue" className="eyebrow">Waiting for a decision</h2><span className="meta">{suggestions.length}</span></div>
      {suggestions.length===0?<p className="mt-4 text-muted">Nothing new. The scout runs once a day after the news fetch.</p>
        :<ul className="mt-4 divide-y divide-[var(--line)]">{suggestions.map(({key,label,runDate,details:c})=><li key={key} className="py-5 first:pt-2">
          <p className="meta">{c.topicLabel} · {c.kind} · {c.publisher} · {c.publishedAt.slice(0,10)} · proposed {runDate}</p>
          <a href={c.url} target="_blank" rel="noreferrer" className="mt-1.5 block text-[17px] leading-snug hover:underline">{c.title}</a>
          <p className="meta mt-1.5">Matched: {c.matched.join(", ")}</p>
          {c.alsoReported.length>0&&<ul className="mt-2 space-y-1">{c.alsoReported.map((e)=><li key={e.url} className="text-[13px] text-muted">Also: <a href={e.url} target="_blank" rel="noreferrer" className="hover:text-ink hover:underline">{e.title}</a> · {e.publisher}</li>)}</ul>}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <form action={approve}><input type="hidden" name="key" value={key}/><button className="pill pill-sm pill-active">Approve</button></form>
            <form action={dismiss} className="flex items-center gap-2"><input type="hidden" name="key" value={key}/><input type="hidden" name="label" value={label}/>
              <select name="reason" aria-label="Reason for dismissing" className="pill pill-sm bg-transparent">{DISMISS_REASONS.map((r)=><option key={r}>{r}</option>)}</select>
              <button className="pill pill-sm">Dismiss</button>
            </form>
          </div>
        </li>)}</ul>}
    </section>
    <section className="card mt-2 p-6 md:p-8" aria-labelledby="approved">
      <div className="flex items-baseline justify-between gap-4"><h2 id="approved" className="eyebrow">Approved, waiting to be added</h2><span className="meta">{waiting.length}</span></div>
      {waiting.length===0?<p className="mt-4 text-muted">None waiting.</p>
        :<ul className="mt-4 space-y-3">{waiting.map((a)=><li key={a.key} className="flex flex-wrap items-baseline justify-between gap-3">
          <span><a href={a.url} target="_blank" rel="noreferrer" className="hover:underline">{a.label}</a> <span className="meta">· {a.topic} · approved {a.approvedAt.slice(0,10)}</span></span>
          <form action={undoApproval}><input type="hidden" name="key" value={a.key}/><button className="pill pill-sm">Undo</button></form>
        </li>)}</ul>}
      <p className="meta mt-5">Ask Claude to add the approved suggestions: each source is read, fetched and hashed, then added to src/lib/frontier/forecasts.ts with the forecasts it supports.</p>
    </section>
  </AppShell>;
}
