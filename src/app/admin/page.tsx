import type {Metadata} from "next";
import Link from "next/link";
import {cache} from "react";
import {notFound} from "next/navigation";
import {AppShell} from "@/components/layout/app-shell";
import {PageHero} from "@/components/layout/page-hero";
import {currentAdmin} from "@/lib/account/admin";
import {dailySignups,isSetUp,signInMethods,signupSummary} from "@/lib/account/admin-stats";
import {countAccounts,listAccountsForAdmin} from "@/lib/account/store";
import {removeAccount,signOutEverywhere} from "./actions";

// One admin check per request, shared by the metadata and the page. Others get the not-found title too, so the
// response doesn't reveal that this page exists.
const adminForRequest=cache(currentAdmin);
export async function generateMetadata():Promise<Metadata>{
  const admin=await adminForRequest().catch(()=>null);
  return {title:admin?"Admin":"Page not found",robots:{index:false,follow:false}};
}
export const dynamic="force-dynamic";

const LIST_LIMIT=200;
const date=new Intl.DateTimeFormat("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"});
const dateTime=new Intl.DateTimeFormat("en-US",{month:"short",day:"numeric",hour:"numeric",minute:"2-digit",timeZone:"UTC",timeZoneName:"short"});
const shortDay=new Intl.DateTimeFormat("en-US",{month:"short",day:"numeric",timeZone:"UTC"});

function Stat({label,value,note}:{label:string;value:number;note?:string}){
  return <div className="rounded-xl border border-[var(--line)] px-4 py-3">
    <p className="meta">{label}</p>
    <p className="mt-1 text-[26px] font-light tabular-nums leading-none">{value.toLocaleString("en-US")}</p>
    {note&&<p className="meta mt-1.5">{note}</p>}
  </div>;
}

// Private: anyone who is not a signed-in admin (ADMIN_EMAILS, see src/lib/account/admin.ts) gets the site's 404 page.
export default async function AdminPage(){
  const admin=await adminForRequest();
  if(!admin)notFound();
  const now=new Date();
  const [accounts,total]=await Promise.all([listAccountsForAdmin(LIST_LIMIT),countAccounts()]);
  const summary=signupSummary(accounts,total,now);
  const days=dailySignups(accounts,now,30);
  const most=Math.max(0,...days.map((d)=>d.count));
  const peak=Math.max(1,most);
  const partial=total>accounts.length;

  return <AppShell active="account">
    <PageHero tone="teal" eyebrow="Account · Admin" title="Admin"
      lede={<p>Sign-ups and accounts on Frontier Drift. Only addresses listed in ADMIN_EMAILS can open this page. Email addresses are stored only as one-way hashes, so they can’t be shown here.</p>}/>

    <section className="card p-6 md:p-8" aria-labelledby="signups">
      <h2 id="signups" className="eyebrow">Sign-ups</h2>
      <div className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-4">
        <Stat label="Accounts" value={summary.total}/>
        <Stat label="New in 7 days" value={summary.last7}/>
        <Stat label="New in 30 days" value={summary.last30}/>
        <Stat label="Fully set up" value={summary.setUp} note="Email confirmed and password set"/>
      </div>
      <figure className="mt-6">
        <figcaption className="meta">Sign-ups per day, last 30 days (UTC)</figcaption>
        <div className="mt-3 flex h-24 items-end gap-[3px]" role="img" aria-label={`Sign-ups per day for the last 30 days: ${days.map((d)=>`${shortDay.format(new Date(d.day))} ${d.count}`).join(", ")}`}>
          {days.map((d)=><div key={d.day} title={`${shortDay.format(new Date(d.day))}: ${d.count}`} className="flex-1 rounded-t-[3px] bg-[var(--ink)]" style={{height:d.count?`${Math.max(6,(d.count/peak)*100)}%`:"2px",opacity:d.count?.75:.2}}/>)}
        </div>
        <div className="meta mt-1.5 flex justify-between"><span>{shortDay.format(new Date(days[0].day))}</span><span>Busiest day: {most}</span><span>Today</span></div>
      </figure>
      {partial&&<p className="meta mt-4">Recent counts use the newest {accounts.length.toLocaleString("en-US")} accounts.</p>}
    </section>

    <section className="card mt-2 p-6 md:p-8" aria-labelledby="users">
      <div className="flex items-baseline justify-between gap-4"><h2 id="users" className="eyebrow">Users</h2><span className="meta">{summary.activeLast7} seen in the last 7 days</span></div>
      {accounts.length===0?<p className="mt-4 text-muted">No accounts yet.</p>
        :<ul className="mt-4 divide-y divide-[var(--line)]">{accounts.map((a)=>{
          const self=a.id===admin.accountId;
          const methods=signInMethods(a);
          return <li key={a.id} className="grid gap-3 py-4 first:pt-1 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
            <div className="min-w-0">
              <p className="text-[15px]">
                <span className="font-mono text-[13px]">{a.id.slice(0,8)}</span>
                {self&&<span className="pill pill-sm ml-2">You</span>}
                <span className={`pill pill-sm ml-2 ${isSetUp(a)?"pill-active":""}`}>{isSetUp(a)?"Set up":"Setup unfinished"}</span>
              </p>
              <p className="meta mt-1">Joined {date.format(new Date(a.createdAt))} · last seen {dateTime.format(new Date(a.lastSeenAt))}</p>
              <p className="meta mt-0.5">{methods.length?methods.join(" · "):"No sign-in method"} · {a.activeSessions===1?"1 active session":`${a.activeSessions} active sessions`}{a.settingsSaved?" · settings saved":""}</p>
            </div>
            {!self&&<div className="flex flex-wrap items-start gap-2 md:justify-end">
              <form action={signOutEverywhere}><input type="hidden" name="account" value={a.id}/><button className="pill pill-sm disabled:cursor-not-allowed disabled:opacity-40" disabled={a.activeSessions===0} title={a.activeSessions===0?"No active sessions":undefined}>Sign out everywhere</button></form>
              <details className="group">
                <summary className="pill pill-sm cursor-pointer list-none">Delete…</summary>
                <form action={removeAccount} className="mt-2 grid max-w-[320px] justify-items-start gap-2">
                  <input type="hidden" name="account" value={a.id}/>
                  <label className="meta flex items-center gap-1.5"><input type="checkbox" name="confirm" value="yes" required/> Delete this account and its settings. This can’t be undone.</label>
                  <button className="pill pill-sm text-[var(--danger,#e5484d)]">Delete account</button>
                </form>
              </details>
            </div>}
          </li>;
        })}</ul>}
      {partial&&<p className="meta mt-4">Showing the newest {accounts.length.toLocaleString("en-US")} of {total.toLocaleString("en-US")}.</p>}
    </section>

    <section className="card mt-2 p-6 md:p-8" aria-labelledby="editor-tools">
      <h2 id="editor-tools" className="eyebrow">Editor tools</h2>
      <p className="mt-3"><Link href="/account/suggestions" className="hover:underline">Forecast suggestions</Link> <span className="meta">· stories the scout proposed for the Horizon page</span></p>
      <p className="mt-3"><Link href="/account/in-focus" className="hover:underline">In focus drafts</Link> <span className="meta">· the daily story panels waiting for approval</span></p>
    </section>
  </AppShell>;
}
