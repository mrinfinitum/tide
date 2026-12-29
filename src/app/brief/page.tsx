import type {Metadata} from "next";
import Link from "next/link";
import {AppShell} from "@/components/layout/app-shell";
import {PageHero} from "@/components/layout/page-hero";
import {SectionHeading} from "@/components/ui/section-heading";
import {RecordRow} from "@/components/frontier/record-row";
import {NewsletterForm} from "@/components/newsletter/newsletter-signup";
import {JsonLd} from "@/components/frontier/json-ld";
import {turnstileSiteKey} from "@/lib/account/turnstile";
import {newsletterEnabled} from "@/lib/newsletter/config";
import {CONFIRM_HOURS_TEXT} from "@/lib/newsletter/messages";
import {evidenceTotals} from "@/lib/frontier/records-insights";
import {filterRecords,latestRecords,parseRecordFilters} from "@/lib/frontier/records";
import {pageMetadata} from "@/lib/frontier/seo";
import {sectionGraph} from "@/lib/frontier/structured-data";

// The Frontier Brief's own page: what the free weekly email holds, the newest verified records as a sample of it, and
// the sign-up form (the same list, endpoint and confirmation email as the footer box). Ads point here. While the list
// is switched off the page says so and shows no form, so nobody leaves an address that would never get a reply.

export const metadata:Metadata=pageMetadata({title:"The Frontier Brief",description:"The free weekly email from Frontier Drift: new verified AI incidents, the stories that mattered and what changed in the forecasts, every item linked to its source.",path:"/brief"});

const ISSUE=[
  {title:"Newly verified records",body:"AI incidents added or updated that week, each with its sources, the time they were retrieved and a hash of what was retrieved."},
  {title:"The stories that mattered",body:"A short list from the news desk, each with its publisher and date, and a line on why it matters. No story without a link."},
  {title:"What changed in the forecasts",body:"Any forecast to 2045 that moved, and the present-day signal that moved it. Scenarios are labeled as scenarios."},
] as const;

export default function BriefPage(){
  const on=newsletterEnabled();
  const siteKey=turnstileSiteKey();
  const all=latestRecords().filter((item)=>item.record.status!=="scenario-2045");
  const newest=filterRecords(all,parseRecordFilters({})).slice(0,3);
  const evidence=evidenceTotals(all);
  const promise=<p className="text-[13px] leading-6 text-inverse-muted">We email a link to confirm; until you press it you&apos;re not on the list. Every issue has a one-click unsubscribe. <Link href="/privacy#newsletter" className="underline underline-offset-2 hover:text-white">How we keep your address</Link>.</p>;
  return <AppShell active="brief">
    <JsonLd data={sectionGraph("/brief","WebPage")}/>
    <PageHero tone="blue" eyebrow="Free · by email once a week" title="The Frontier Brief"
      lede={<p>What AI actually did this week, checked. The newly verified AI incidents, the stories that mattered and what changed in the forecasts to 2045, in one short email. Every item links to its source, with its date.</p>}
      stats={[{value:all.length,label:"Verified incidents on record"},{value:evidence.publishers,label:"Publishers cited"}]}
      actions={on
        ?<div className="grid w-full max-w-xl gap-3"><NewsletterForm turnstileSiteKey={siteKey} inverse id="brief-email-top"/>{promise}</div>
        :<p className="text-[14px] leading-6 text-inverse-muted">Sign-up opens soon. Until then, new incidents appear on the <Link href="/records" className="underline underline-offset-2 hover:text-white">Records</Link> page as they are verified.</p>}/>

    <section className="page-section"><SectionHeading index="01" eyebrow="Each issue" title="What's in it"/>
      <ol className="grid gap-2 md:grid-cols-3">{ISSUE.map((part,index)=><li key={part.title} className="card flex flex-col p-6 md:p-7">
        <span aria-hidden className="mono text-[12px] text-muted">{String(index+1).padStart(2,"0")}</span>
        <h3 className="mt-3 text-[19px] leading-snug tracking-[-.01em]">{part.title}</h3>
        <p className="mt-2 text-[14.5px] leading-6 text-muted">{part.body}</p>
      </li>)}</ol>
    </section>

    {newest.length>0&&<section className="page-section"><SectionHeading index="02" eyebrow="A sample" title="The latest verified records" aside={<Link href="/records" className="pill pill-sm shrink-0 text-muted hover:text-ink">All records →</Link>}/>
      <div className="grid gap-2 lg:grid-cols-3">{newest.map((item)=><RecordRow key={item.record.id} record={item.record}/>)}</div>
    </section>}

    {on&&<section aria-labelledby="brief-signup" className="glow-panel glow-soft hero-frame glow-blue mt-8 grid gap-6 rounded-panel px-6 py-9 md:grid-cols-2 md:items-center md:px-10">
      <div>
        <h2 id="brief-signup" className="display text-[clamp(1.6rem,2.6vw,2.2rem)] leading-tight">Get the next issue</h2>
        <p className="mt-2 text-[14.5px] leading-6 text-inverse-muted">Free, once a week. The confirmation link works for {CONFIRM_HOURS_TEXT}.</p>
      </div>
      <div className="grid gap-3"><NewsletterForm turnstileSiteKey={siteKey} inverse id="brief-email-bottom"/>{promise}</div>
    </section>}
  </AppShell>;
}
