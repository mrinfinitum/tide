import type {Metadata} from "next";
import {notFound} from "next/navigation";
import {AppShell} from "@/components/layout/app-shell";
import {PageHero} from "@/components/layout/page-hero";
import {IssueForm} from "@/components/newsletter/issue-form";
import {currentAdmin} from "@/lib/account/admin";
import {absoluteUrl} from "@/lib/frontier/site";
import {postalAddress,sendingBlockers} from "@/lib/newsletter/config";
import {INTRO_MAX,NOTE_MAX,parseIssueContent,shortDate,SUBJECT_MAX} from "@/lib/newsletter/issue";
import {issueHtml} from "@/lib/newsletter/issue-render";
import {confirmedSubscribers,listIssues,tablesMissing,type StoredIssue} from "@/lib/newsletter/issue-store";

export const metadata:Metadata={title:"Newsletter",robots:{index:false,follow:false}};
export const dynamic="force-dynamic";

const FIELD="mt-1.5 block w-full rounded-lg border border-[var(--line)] bg-transparent p-3 text-[15px] leading-6";
const STATUS={draft:"Draft",approved:"Approved",sent:"Sent"} as const;

// Private: anyone who is not a signed-in editor (see src/lib/account/admin.ts) gets the site's 404 page.
export default async function NewsletterPage(){
  if(!(await currentAdmin()))notFound();
  const loaded=await Promise.all([listIssues(),confirmedSubscribers()]).catch((error)=>tablesMissing(error)?null:Promise.reject(error));
  const blockers=[...(loaded?[]:["The newsletter tables don't exist in the database yet (migration 202701020033)."]),...sendingBlockers()];
  const [issues,subscribers]=loaded??[[],0];
  const [current,...older]=issues;
  return <AppShell active="account">
    <PageHero tone="blue" eyebrow="Account · Editors" title="The Frontier Brief"
      lede={<p>Each Friday morning the site drafts an issue from the week&apos;s records, stories, forecasts and threat index. Nothing goes to subscribers until you approve it here.</p>}
      stats={[{value:subscribers,label:"Confirmed subscribers"}]}/>
    {blockers.length>0&&<section className="card mb-2 p-6 md:p-8" aria-labelledby="blockers">
      <h2 id="blockers" className="eyebrow">Sending is off</h2>
      <p className="mt-2 text-sm">You can draft with the button below, edit and approve. Nothing is drafted on its own or emailed to subscribers until these are done:</p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{blockers.map((b)=><li key={b}>{b}</li>)}</ul>
    </section>}
    {current?<Issue issue={current} sendingOn={!blockers.length}/>:<section className="card p-6 md:p-8"><p>No issue yet.</p></section>}
    <section className="card mt-2 p-6 md:p-8"><IssueForm><button name="intent" value="draft" className="pill">Draft an issue now</button></IssueForm></section>
    {older.length>0&&<section className="card mt-2 p-6 md:p-8" aria-labelledby="older"><h2 id="older" className="eyebrow">Earlier issues</h2>
      <ul className="mt-3 space-y-2 text-sm">{older.map((i)=><li key={i.id} className="flex flex-wrap justify-between gap-2"><span>{i.subject}</span><span className="meta">{STATUS[i.status]} · {i.delivered} delivered{i.problems?`, ${i.problems} not confirmed`:""}</span></li>)}</ul></section>}
  </AppShell>;
}

function Issue({issue,sendingOn}:{issue:StoredIssue;sendingOn:boolean}){
  const content=parseIssueContent(issue.content);
  if(!content)return <section className="card p-6 md:p-8" role="alert">This issue can&apos;t be read.</section>;
  const editable=issue.status==="draft";
  const html=issueHtml({subject:issue.subject,intro:issue.intro,content,postalAddress:postalAddress()??"[Mailing address not set yet]",unsubscribeUrl:absoluteUrl("/newsletter/unsubscribe")});
  return <section className="card p-6 md:p-8" aria-labelledby="issue">
    <div className="flex flex-wrap items-baseline justify-between gap-3"><h2 id="issue" className="h-section">{issue.subject}</h2><span className="pill pill-sm">{STATUS[issue.status]}</span></div>
    <div className="mt-5 grid gap-8 lg:grid-cols-2">
      <div>{editable?<IssueForm>
        {/* The key puts the saved words back in the fields after each save; it sits inside the form so the form's
            own message stays on screen. */}
        <div key={issue.contentHash}>
        <input type="hidden" name="id" value={issue.id}/><input type="hidden" name="hash" value={issue.contentHash}/>
        <label className="meta block">Subject<input name="subject" defaultValue={issue.subject} maxLength={SUBJECT_MAX} required className={`${FIELD} text-ink`}/></label>
        <label className="meta mt-4 block">Opening words (optional)<textarea name="intro" defaultValue={issue.intro} maxLength={INTRO_MAX} rows={4} className={`${FIELD} text-ink`}/></label>
        <fieldset className="mt-5"><legend className="meta">Stories: tick the ones to send, and add a line on why each matters</legend>
          <ul className="mt-2 divide-y divide-[var(--line)]">{content.stories.map((s)=><li key={s.id} className="py-3">
            <label className="flex items-start gap-3 text-[15px] leading-6"><input type="checkbox" name={`include-${s.id}`} defaultChecked={s.include} className="mt-1.5"/><span>{s.headline} <span className="meta">{s.publisher}, {shortDate(s.publishedAt)}{s.publishers>1?` · about ${s.publishers} publishers, by matching headlines`:""}</span></span></label>
            <input name={`note-${s.id}`} defaultValue={s.note} maxLength={NOTE_MAX} placeholder="Why it matters" aria-label={`Why it matters: ${s.headline}`} className={`${FIELD} !p-2`}/>
          </li>)}</ul></fieldset>
        <div className="mt-5 flex flex-wrap gap-2">
          <button name="intent" value="save" className="pill">Save and update preview</button>
          <button name="intent" value="test" className="pill">Send me a test</button>
          <button name="intent" value="approve" className="pill pill-active">Approve</button>
        </div>
        </div>
      </IssueForm>:<IssueForm>
        <input type="hidden" name="id" value={issue.id}/>
        {issue.status==="sent"?<p className="text-sm">Sent {issue.sentAt&&shortDate(issue.sentAt)} to {issue.delivered} {issue.delivered===1?"subscriber":"subscribers"}{issue.problems?`; ${issue.problems} not confirmed`:""}.</p>
          :<><p className="text-sm">{issue.delivered?`Going out: ${issue.delivered} delivered so far.`:sendingOn?"Goes out on the next morning run.":"Approved, but sending is off, so it stays here."}</p>
            {issue.delivered+issue.problems===0&&<button name="intent" value="unapprove" className="pill mt-3">Take back approval</button>}</>}
      </IssueForm>}</div>
      <div><p className="meta">{editable?"Preview of the saved draft":"What subscribers get"}</p>
        <iframe title="Email preview" srcDoc={html} sandbox="" className="mt-2 h-[760px] w-full rounded-lg border border-[var(--line)] bg-white"/></div>
    </div>
  </section>;
}
