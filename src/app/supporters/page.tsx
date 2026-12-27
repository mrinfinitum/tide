import type {Metadata} from "next";
import Image from "next/image";
import Link from "next/link";
import type {ReactNode} from "react";
import {AppShell} from "@/components/layout/app-shell";
import {JsonLd} from "@/components/frontier/json-ld";
import {ContactLine} from "@/components/legal/legal-parts";
import {CountUp} from "@/components/legal/count-up";
import {JoinBar} from "@/components/legal/join-bar";
import {SupporterForm} from "@/components/legal/supporter-form";
import {ENTITIES} from "@/lib/frontier/entities";
import {FORECAST_HORIZONS, FORECASTS, forecastsFor} from "@/lib/frontier/forecasts";
import {GALLERY_SCENES} from "@/lib/frontier/gallery";
import {horizonCountdown} from "@/lib/frontier/horizon-countdown";
import {readableDate} from "@/lib/frontier/presentation";
import {filterRecords, latestRecords} from "@/lib/frontier/records";
import {evidenceTotals} from "@/lib/frontier/records-insights";
import {SUPPORT_OTHER_MINIMUM, SUPPORT_PLANS, SUPPORT_REFUND_DAYS} from "@/lib/frontier/support";
import {pageMetadata} from "@/lib/frontier/seo";
import {sectionGraph} from "@/lib/frontier/structured-data";
import {currentTimeMs} from "@/lib/frontier/timeline";

export const metadata: Metadata = pageMetadata({title: "Become a supporter", description: "The future is still being written. Help keep Frontier Drift, the free and independent record of technology risk, free for everyone: voluntary one-time or monthly payments through Stripe, what they pay for, refunds and cancelling.", path: "/supporters"});

/** One concept picture per forecast horizon, from the 2045 gallery. */
const HORIZON_SCENES: Record<number, string> = {2030: "kneeling-robot", 2035: "compute-hall", 2045: "coastal-city"};

function Arrow() {
  return <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden><path d="M5 11 11 5M6 5h5v5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}

/** A section heading: a small label, then a large light line. */
function Heading({eyebrow, title, id, children}: {eyebrow: string; title: ReactNode; id: string; children?: ReactNode}) {
  return <div className="max-w-2xl">
    <p className="eyebrow">{eyebrow}</p>
    <h2 id={id} className="display mt-3 scroll-mt-24 text-[clamp(2rem,4vw,3.25rem)]">{title}</h2>
    {children && <p className="mt-4 text-[16px] leading-7 text-muted text-pretty">{children}</p>}
  </div>;
}

/** The three reasons, each with a line icon. */
const REASONS: Array<{title: string; body: string; icon: ReactNode}> = [
  {title: "Keep track of the news", body: "Every day, Frontier Drift collects the news on AI, energy and the economy, and checks it against the sources. You see what changed, when, and who said so.",
    icon: <path d="M4 6.5h11M4 10h11M4 13.5h7M17 6v10a2 2 0 0 0 2-2V8h-2" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>},
  {title: "Know what is real", body: "Verified incidents keep their sources, with a fingerprint of each page as it was read. Forecasts are labelled as forecasts. No ads, no paywall, and nobody pays to change the record.",
    icon: <path d="M11 3.5 4.5 6v4.5c0 4 2.8 6.6 6.5 8 3.7-1.4 6.5-4 6.5-8V6L11 3.5Zm-2.8 7.7 2 2 3.8-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>},
  {title: "Help change the future", body: "Nothing about 2045 is settled. Each forecast says what would prove it wrong, so readers, reporters and lawmakers can see the turns coming while there is still time to choose.",
    icon: <path d="M3.5 17.5c3-1 4.5-3.5 6-6.5s3.5-5.5 9-6.5M14 4.5h4.5V9M3.5 12.5v5h5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>},
];

const QUESTIONS: Array<{q: string; a: ReactNode}> = [
  {q: "What does my payment pay for?", a: "The running costs behind every record and forecast: hosting, the database, and the daily jobs that collect the news and check it against its sources. Everything on the site stays free for everyone."},
  {q: "Is it a charity? Is my payment tax-deductible?", a: <>No. Frontier Drift is an independent publisher, <strong>not a registered charity or 501(c)(3) organisation</strong>. Payments are <strong>not tax-deductible</strong> and unlock nothing.</>},
  {q: "Does supporting give me a say in what is recorded?", a: <>No. Supporters get no say over what is recorded or how it is scored. The methods stay public on the <Link href="/taxonomy">taxonomy</Link> and <Link href="/threat">threat index</Link> pages.</>},
  {q: "How do I cancel a monthly payment?", a: "A monthly payment renews on the same day each month until you cancel. Write to us from the address you paid with and we'll cancel it and confirm. You won't be charged again after we confirm."},
  {q: "Can I get a refund?", a: <>Yes. Ask within <strong>{SUPPORT_REFUND_DAYS} days</strong> of a payment for a full refund, no reason needed. It goes back to the card you paid with; your bank may take a few days to show it.</>},
  {q: "What happens to my card details and data?", a: <>You pay on Stripe&apos;s checkout page, so your card details go to Stripe and never reach this site. Stripe tells us the amount, the date and the name and email you gave; we use them only to answer you, refund or cancel. No mailing lists, no marketing. Stripe keeps payment records under its own <a href="https://stripe.com/privacy" target="_blank" rel="noopener noreferrer">privacy policy</a>; ours is on the <Link href="/privacy">privacy page</Link>.</>},
  {q: "Can I help without paying?", a: <>Yes. Share a record, a forecast or the threat index with someone who would find it useful; tell us about an error or a missing source; and link to Frontier Drift when you use its data, as the <Link href="/terms">terms</Link> describe.</>},
];

export default function SupportersPage() {
  const records = latestRecords();
  const verified = filterRecords(records, {status: "verified"});
  const latest = verified.map((item) => item.record).sort((a, b) => b.occurred_at.localeCompare(a.occurred_at)).slice(0, 3);
  const nowMs = currentTimeMs();
  const horizons = FORECAST_HORIZONS.map((horizon) => {
    const lead = forecastsFor({horizon})[0];
    const scene = GALLERY_SCENES.find((item) => item.slug === HORIZON_SCENES[horizon]);
    return lead ? {lead, scene, ...horizonCountdown(horizon, nowMs)} : null;
  }).filter((item) => item !== null);
  // Counted from the published record and forecast files, so these always match the rest of the site.
  const counts: Array<{value: number; label: string}> = [
    {value: verified.length, label: "verified AI incident records"},
    {value: evidenceTotals(verified).sources, label: "sources cited and fingerprinted"},
    {value: FORECASTS.length, label: "forecasts to 2045, each with what would prove it wrong"},
    {value: ENTITIES.length, label: "people, companies, models and projects tracked"},
  ];
  const open = SUPPORT_PLANS.some((plan) => plan.amounts.length > 0 || plan.other);

  return <AppShell active="supporters">
    <JsonLd data={sectionGraph("/supporters", "WebPage")}/>
    <div className="space-y-6">

      {/* Hero: the headline with the 2045 picture showing through its last words, and the checkout beside it. */}
      <header className="card overflow-hidden p-6 md:p-10 lg:p-12">
        <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_.85fr] lg:gap-14">
          <div className="min-w-0">
            <p className="eyebrow kicker [--kicker:var(--verified)]">Supporters · no ads, no paywall</p>
            <h1 className="display mt-6 text-[clamp(2.4rem,5vw,4.4rem)] leading-[.98]">
              The future is still
              <span className="mt-1 block clip-photo pb-[.08em] [--clip-photo:url('/images/hero-2045.webp')] text-[clamp(3.6rem,9.5vw,8.6rem)] font-semibold leading-[.86] tracking-[-.055em]">being written.</span>
            </h1>
            <p className="mt-7 max-w-xl text-[18px] leading-8 text-muted text-pretty">Keep track of the news. Help change the future. Frontier Drift is an independent record of technology risk, free for everyone, and readers pay for it by choice.</p>
            <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-[14px] text-muted">
              {[`From $${SUPPORT_OTHER_MINIMUM}`, "Cancel monthly any time", `${SUPPORT_REFUND_DAYS}-day refunds`].map((item) => <li key={item} className="flex items-center gap-2">
                <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden className="text-[var(--verified)]"><path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>{item}
              </li>)}
            </ul>
          </div>
          <div id="join" className="min-w-0 scroll-mt-24 rounded-[var(--radius-inner)] bg-[var(--raised)] p-6 shadow-[inset_0_0_0_1px_var(--hairline),0_30px_60px_-40px_rgba(0,0,0,.45)] md:p-8">
            <h2 className="text-[20px] font-medium tracking-[-.015em]">Become a supporter</h2>
            <p className="meta mb-6 mt-1">Choose how often and how much.</p>
            {open ? <SupporterForm plans={SUPPORT_PLANS}/>
              : <p className="text-[15px] leading-7 text-muted">Payments aren&apos;t open yet. Until they are, sharing, correcting and citing the record make just as much difference.</p>}
          </div>
        </div>
      </header>

      <section aria-labelledby="why" className="card p-6 md:p-10 lg:p-12">
        <Heading eyebrow="Why support" id="why" title="A record of what is changing, free for anyone who needs it"/>
        <ol className="mt-10 grid gap-4 md:grid-cols-3">
          {REASONS.map((reason, index) => <li key={reason.title} className="flex flex-col rounded-[var(--radius-inner)] bg-[var(--raised)] p-6 shadow-[inset_0_0_0_1px_var(--hairline)]">
            <div className="flex items-center justify-between">
              <span className="grid size-11 place-items-center rounded-full bg-[color-mix(in_srgb,var(--verified)_14%,transparent)] text-[var(--verified)]"><svg viewBox="0 0 22 22" width="22" height="22" aria-hidden>{reason.icon}</svg></span>
              <span className="mono text-[12px] text-muted">0{index + 1}</span>
            </div>
            <h3 className="mt-8 text-[20px] font-medium tracking-[-.015em]">{reason.title}</h3>
            <p className="mt-2 text-[15px] leading-7 text-muted">{reason.body}</p>
          </li>)}
        </ol>
      </section>

      <section aria-labelledby="now" className="card p-6 md:p-10 lg:p-12">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <Heading eyebrow="Being written now" id="now" title="What comes next is still open">Three of the forecasts, and how much of the road to each has already gone by.</Heading>
          <Link href="/horizon-2045" className="pill !px-4 !py-2 text-[14px]">All forecasts <Arrow/></Link>
        </div>
        <ul className="mt-10 grid gap-4 md:grid-cols-3">
          {horizons.map(({lead, scene, horizon, yearsLeft, elapsed}) => <li key={horizon}>
            <Link href={`/horizon-2045#${lead.id}`} className="group flex h-full flex-col overflow-hidden rounded-[var(--radius-inner)] bg-[var(--raised)] shadow-[inset_0_0_0_1px_var(--hairline)]">
              {scene && <div className="relative aspect-[16/10] overflow-hidden">
                <Image src={scene.src} alt="" fill sizes="(min-width: 768px) 30vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"/>
                <span className="absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[11px] text-white backdrop-blur">Concept image · AI-generated</span>
              </div>}
              <div className="flex flex-1 flex-col p-5">
                <span className="t-source !text-scenario">{horizon} · {lead.id}</span>
                <h3 className="mt-2 text-[18px] font-medium leading-snug tracking-[-.012em]">{lead.claim}</h3>
                <p className="mt-2 line-clamp-3 text-[14px] leading-6 text-muted">{lead.story}</p>
                <div className="mt-auto pt-6">
                  <div className="h-1.5 overflow-hidden rounded-full bg-[var(--chip)]" role="img" aria-label={`${Math.round(elapsed * 100)}% of the time from 2026 to ${horizon} has passed`}>
                    <div className="grow-bar h-full origin-left rounded-full bg-[var(--ink)]" style={{width: `${Math.max(2, elapsed * 100)}%`}}/>
                  </div>
                  <p className="meta mt-2 flex justify-between"><span>{yearsLeft === 0 ? "Horizon reached" : `${yearsLeft} ${yearsLeft === 1 ? "year" : "years"} to go`}</span><span>2026 → {horizon}</span></p>
                </div>
              </div>
            </Link>
          </li>)}
        </ul>
        {latest.length > 0 && <div className="mt-10 border-t border-[var(--hairline)] pt-6">
          <p className="eyebrow">Latest on the record</p>
          <ul className="mt-4 grid gap-x-8 gap-y-4 md:grid-cols-3">
            {latest.map((record) => <li key={record.id}>
              <Link href={`/records/${record.id}`} className="group block">
                <span className="meta">{readableDate(record.occurred_at)} · {record.id}</span>
                <span className="mt-1 line-clamp-2 block text-[15px] leading-6 group-hover:underline">{record.title}</span>
              </Link>
            </li>)}
          </ul>
        </div>}
      </section>

      {/* The record in figures: the site's dark header panel, figures counting up as they arrive. */}
      <section aria-label="The record in figures" className="glow-panel glow-soft glow-teal hero-frame rounded-panel px-6 py-12 md:px-12 md:py-14">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
          {counts.map((count) => <div key={count.label} className="flex flex-col-reverse justify-end gap-3 border-l border-white/[.14] pl-5">
            <dt className="max-w-[16rem] text-[14px] leading-6 text-inverse-muted">{count.label}</dt>
            <dd className="number text-[clamp(2.6rem,5vw,4.2rem)] leading-none"><CountUp value={count.value}/></dd>
          </div>)}
        </dl>
        <div className="mt-12 flex flex-wrap items-center justify-between gap-6 border-t border-white/10 pt-8">
          <p className="max-w-xl text-[17px] leading-7 text-inverse-muted text-pretty">All of it free to read, use and cite, with <span className="text-inverse-text">no ads and no paywall</span>. Supporters keep it that way.</p>
          <a href="#join" className="inline-flex items-center gap-2 rounded-full bg-[#f4f4f4] py-2 pl-5 pr-2 text-[15px] font-medium text-[#0b0b0b] transition-opacity hover:opacity-90">Become a supporter <span className="grid size-8 place-items-center rounded-full bg-[#0b0b0b] text-[#f4f4f4]"><Arrow/></span></a>
        </div>
      </section>

      <section aria-labelledby="questions" className="card grid gap-10 p-6 md:p-10 lg:grid-cols-[.8fr_1.2fr] lg:p-12">
        <div>
          <Heading eyebrow="The fine print" id="questions" title="Questions"/>
          <div className="mt-6 text-[14px] leading-6 text-muted [&_a]:text-link [&_a]:text-ink">
            <ContactLine purpose="Refunds, cancellations and questions about a payment"/>
          </div>
        </div>
        <div className="divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
          {QUESTIONS.map((item) => <details key={item.q} className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[16px] font-medium [&::-webkit-details-marker]:hidden">
              {item.q}
              <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--chip)] transition-transform duration-200 group-open:rotate-45">
                <svg viewBox="0 0 16 16" width="12" height="12"><path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
              </span>
            </summary>
            <div className="pb-6 pr-12 text-[15px] leading-7 text-muted [&_a]:text-link [&_a]:text-ink [&_strong]:font-medium [&_strong]:text-ink">{item.a}</div>
          </details>)}
        </div>
      </section>

      {/* Closing call over the 2045 picture: dark in both themes, so the white type always reads. */}
      <section aria-labelledby="close" className="relative isolate overflow-hidden rounded-panel px-6 py-20 text-center text-white md:py-24">
        <Image src="/images/hero-2045.webp" alt="" fill sizes="100vw" className="-z-10 object-cover object-[50%_65%]"/>
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(8,10,10,.55),rgba(8,10,10,.82))]"/>
        <h2 id="close" className="display mx-auto max-w-3xl text-[clamp(2.2rem,5vw,4rem)]">Help write what happens next.</h2>
        <p className="mx-auto mt-4 max-w-xl text-[17px] leading-7 text-white/75">Keep the record open for everyone watching where technology is taking us.</p>
        <a href="#join" className="mt-8 inline-flex items-center gap-2 rounded-full bg-white py-2 pl-5 pr-2 text-[15px] font-medium text-[#0b0b0b] transition-opacity hover:opacity-90">Become a supporter <span className="grid size-8 place-items-center rounded-full bg-[#0b0b0b] text-white"><Arrow/></span></a>
        <p className="mt-6 text-[12px] text-white/55">Concept image of 2045 · AI-generated</p>
      </section>
    </div>
    <JoinBar target="join"/>
  </AppShell>;
}
