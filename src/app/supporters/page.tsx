import type {Metadata} from "next";
import Image from "next/image";
import Link from "next/link";
import type {ReactNode} from "react";
import {AppShell} from "@/components/layout/app-shell";
import {JsonLd} from "@/components/frontier/json-ld";
import {ContactLine} from "@/components/legal/legal-parts";
import {SupporterForm} from "@/components/legal/supporter-form";
import {ENTITIES} from "@/lib/frontier/entities";
import {FORECASTS} from "@/lib/frontier/forecasts";
import {LEGAL_UPDATED} from "@/lib/frontier/legal";
import {filterRecords, latestRecords} from "@/lib/frontier/records";
import {SUPPORT_OTHER_MINIMUM, SUPPORT_PLANS, SUPPORT_REFUND_DAYS} from "@/lib/frontier/support";
import {pageMetadata} from "@/lib/frontier/seo";
import {sectionGraph} from "@/lib/frontier/structured-data";

export const metadata: Metadata = pageMetadata({title: "Become a supporter", description: "Help keep Frontier Drift, the free and independent technology risk reference, free for everyone: voluntary one-time or monthly payments through Stripe, what they pay for, refunds and cancelling.", path: "/supporters"});

/** The page's highlight: a soft tint of the site's teal behind ink text, readable in light and dark themes. Teal, not
 *  the brand gradient, because the figures here are verified counts (see the palette notes in globals.css). */
const HIGHLIGHT = "bg-[color-mix(in_srgb,var(--verified)_17%,transparent)] text-[var(--ink)]";

/** Diagonal strokes for the corners of a panel. Decoration only. */
function Strokes({className}: {className: string}) {
  return <span aria-hidden className={`pointer-events-none absolute h-24 w-40 opacity-60 [background:repeating-linear-gradient(-55deg,currentColor_0_9px,transparent_9px_20px)] ${className}`}/>;
}

/** A small round badge with a bolt, before each point in the cards. */
function Bolt() {
  return <span aria-hidden className={`grid size-7 shrink-0 place-items-center rounded-full ${HIGHLIGHT} !text-[var(--verified)]`}>
    <svg viewBox="0 0 16 16" width="13" height="13"><path d="M9.2 1.5 3.5 9h4l-1 5.5L12.5 7h-4z" fill="currentColor"/></svg>
  </span>;
}

/** inverse: for the ink banner, where the button flips to the page colour. */
function GoButton({href, children, inverse = false}: {href: string; children: ReactNode; inverse?: boolean}) {
  return <a href={href} className={`inline-flex items-center gap-2 rounded-full py-2 pl-4 pr-2 text-[14px] font-medium transition-opacity hover:opacity-90 ${inverse ? "bg-[var(--canvas)] text-[var(--ink)]" : "bg-[var(--ink)] text-[var(--canvas)]"}`}>
    {children}
    <span aria-hidden className={`grid size-7 place-items-center rounded-full ${inverse ? "bg-[var(--ink)] text-[var(--canvas)]" : "bg-[var(--canvas)] text-[var(--ink)]"}`}>
      <svg viewBox="0 0 16 16" width="12" height="12"><path d="M5 11 11 5M6 5h5v5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>
    </span>
  </a>;
}

function SectionTitle({id, title, children}: {id?: string; title: string; children: ReactNode}) {
  return <div id={id} className="mx-auto max-w-2xl scroll-mt-24 pt-6 text-center">
    <h2 className="display text-[clamp(1.8rem,3vw,2.5rem)]">{title}</h2>
    <p className="mt-3 text-[15px] leading-7 text-muted text-pretty">{children}</p>
  </div>;
}

interface Point {title: string; body: ReactNode}

/** One way to help: a tab-like label on top and three points underneath. */
function WayCard({label, points}: {label: string; points: Point[]}) {
  return <section aria-label={label} className="card p-3">
    <h3 className={`inline-block rounded-[var(--radius-inner)] px-4 py-2 text-[14px] font-medium ${HIGHLIGHT}`}>{label}</h3>
    <ul className="mt-3 space-y-2">
      {points.map((point) => <li key={point.title} className="rounded-[var(--radius-inner)] bg-[var(--raised)] p-4 shadow-[inset_0_0_0_1px_var(--hairline)]">
        <div className="flex items-center gap-3"><Bolt/><span className="text-[15px] font-medium">{point.title}</span></div>
        <p className="mt-2 text-[14px] leading-6 text-muted">{point.body}</p>
      </li>)}
    </ul>
  </section>;
}

function FinePrint({title, children}: {title: string; children: ReactNode}) {
  return <div>
    <h3 className="text-[15px] font-medium">{title}</h3>
    <div className="mt-2 space-y-2 text-[14px] leading-6 text-muted [&_a]:text-link [&_a]:text-ink [&_strong]:text-ink">{children}</div>
  </div>;
}

export default function SupportersPage() {
  const records = latestRecords();
  // Counted from the published record and forecast files, so these always match the rest of the site.
  const stats: Array<{value: string; label: string}> = [
    {value: String(filterRecords(records, {status: "verified"}).length), label: "verified AI incident records, each with hashed sources"},
    {value: String(FORECASTS.length), label: "forecasts to 2045, each saying what would prove it wrong"},
    {value: String(ENTITIES.length), label: "people, companies, AI models and projects on the tracker"},
    {value: "0", label: "ads or paywalls"},
  ];
  const open = SUPPORT_PLANS.some((plan) => plan.amounts.length > 0 || plan.other);

  return <AppShell active="supporters">
    <JsonLd data={sectionGraph("/supporters", "WebPage")}/>
    <div className="space-y-6">

      <header className="card relative overflow-hidden px-6 py-10 md:px-12 md:py-14">
        <Strokes className="-left-6 -top-14 text-[color-mix(in_srgb,var(--verified)_55%,transparent)] md:-top-8"/>
        <div className="relative grid items-center gap-10 lg:grid-cols-[1.1fr_.9fr]">
          <div>
            <p className="eyebrow kicker [--kicker:var(--verified)]">Supporters · updated {LEGAL_UPDATED}</p>
            <h1 className="display mt-5 text-[clamp(2.2rem,4.4vw,3.6rem)] leading-[1.15]">
              Help keep Frontier Drift <span className={`box-decoration-clone rounded-[10px] px-2 ${HIGHLIGHT}`}>free for everyone.</span>
            </h1>
          </div>
          <div>
            <p className="text-[16px] leading-7 text-muted text-pretty">Frontier Drift is an independent record of technology risk: verified incidents with their sources, and forecasts that say what would prove them wrong. It has no ads and no paywall. Supporters pay for it, by choice, so it stays open to everyone.</p>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <GoButton href="#join">Become a supporter</GoButton>
              <span className="meta">From ${SUPPORT_OTHER_MINIMUM} · cancel monthly any time</span>
            </div>
          </div>
        </div>
      </header>

      <section className="card grid gap-8 p-6 md:p-10 lg:grid-cols-[.85fr_1.15fr] lg:items-center">
        <div>
          <h2 className="display text-[clamp(1.6rem,2.6vw,2.1rem)]">Readers keep it independent</h2>
          <p className="mt-3 text-[15px] leading-7 text-muted">Every number on the site keeps its source and the time it was checked. That takes hosting, a database and daily jobs that collect and check the news. Supporters cover those costs, and supporting never buys a say in what is recorded.</p>
          <div className="mt-6"><GoButton href="#join">Become a supporter</GoButton></div>
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-8 rounded-[var(--radius-inner)] bg-[var(--raised)] p-6 shadow-[inset_0_0_0_1px_var(--hairline)] md:p-8">
          {/* The figure in ink, as everywhere on the site, under a short teal rule: these are counts of the verified record. */}
          {stats.map((stat) => <div key={stat.label} className="flex flex-col-reverse justify-end gap-2.5 border-t-2 border-[var(--verified)] pt-4">
            <dt className="text-[13px] leading-5 text-muted">{stat.label}</dt>
            <dd className="number text-[clamp(2.2rem,4vw,3.2rem)] leading-none">{stat.value}</dd>
          </div>)}
        </dl>
      </section>

      <SectionTitle id="ways" title="Ways to support">Become a supporter with a one-time or monthly payment, or help for free. Either way, everything on the site stays free for everyone.</SectionTitle>
      <div className="grid gap-6 md:grid-cols-2">
        <WayCard label="One-time" points={[
          {title: "Amount", body: <>Choose $5, $10, $25, $50 or $100, or enter any amount from ${SUPPORT_OTHER_MINIMUM}.</>},
          {title: "Checkout", body: "You pay on Stripe's secure checkout page. Your card details go to Stripe and never reach this site."},
          {title: "Receipt", body: "Stripe emails you a payment receipt. Payments are not tax-deductible."},
        ]}/>
        <WayCard label="Monthly" points={[
          {title: "Amount", body: "Choose $5, $10, $25, $50 or $100 a month."},
          {title: "Billing", body: "Charged in US dollars on the same day each month, until you cancel."},
          {title: "Cancel any time", body: "Write to us from the address you paid with. You won't be charged again after we confirm."},
        ]}/>
        <WayCard label="Free ways to help" points={[
          {title: "Share", body: "Send a record, a forecast or the threat index to someone who would find it useful."},
          {title: "Correct", body: "Tell us about an error or a missing source, so we can fix the record."},
          {title: "Cite", body: <>Link to Frontier Drift when you use its data, as the <Link href="/terms" className="text-link text-ink">terms</Link> describe.</>},
        ]}/>
        <WayCard label="Our promises" points={[
          {title: "Refunds", body: <>Changed your mind? Ask within {SUPPORT_REFUND_DAYS} days for a full refund, no reason needed.</>},
          {title: "No influence", body: <>Supporters get no say over what is recorded or how it is scored. The methods stay public on the <Link href="/taxonomy" className="text-link text-ink">taxonomy</Link> and <Link href="/threat" className="text-link text-ink">threat index</Link> pages.</>},
          {title: "Your data", body: "We use your name and email only to answer you, refund or cancel. No mailing lists, no marketing."},
        ]}/>
      </div>

      <SectionTitle id="join" title="Become a supporter">Choose how often and how much. The button opens Stripe&apos;s checkout in a new tab, which shows the amount before you pay. Nothing is charged until you confirm there.</SectionTitle>
      <section className="card grid gap-6 p-4 md:p-6 lg:grid-cols-[.8fr_1.2fr]">
        <figure className="flex flex-col gap-3">
          <div className="relative min-h-[240px] flex-1 overflow-hidden rounded-[var(--radius-inner)]">
            <Image src="/images/hero-2045.webp" alt="An imagined city in 2045" fill sizes="(min-width: 1024px) 35vw, 100vw" className="object-cover object-[50%_62%]"/>
            <Strokes className="-bottom-6 -right-8 text-white/50"/>
          </div>
          <figcaption className="meta px-1">Concept image of 2045 · AI-generated</figcaption>
        </figure>
        <div className="rounded-[var(--radius-inner)] bg-[var(--raised)] p-6 shadow-[inset_0_0_0_1px_var(--hairline)] md:p-8">
          {open ? <SupporterForm plans={SUPPORT_PLANS}/>
            : <p className="text-[15px] leading-7 text-muted">Payments aren&apos;t open yet. Until they are, the free ways to help above make just as much difference.</p>}
        </div>
      </section>

      {/* Ink panel with a faint teal glow from one corner: the page colour flips, so it reads as the closing call in either theme. */}
      <section className="relative overflow-hidden rounded-[var(--radius-panel)] [background:radial-gradient(110%_130%_at_100%_0%,color-mix(in_srgb,var(--verified)_30%,transparent),transparent_55%)_var(--ink)] px-6 py-14 text-center text-[var(--canvas)] md:px-12">
        <Strokes className="-bottom-6 -left-8 text-[color-mix(in_srgb,var(--verified)_45%,transparent)]"/>
        <Strokes className="-right-8 -top-6 text-[color-mix(in_srgb,var(--canvas)_22%,transparent)]"/>
        <div className="relative mx-auto max-w-2xl">
          <h2 className="display text-[clamp(1.8rem,3.4vw,2.6rem)]">Keep the record open</h2>
          <p className="mt-3 text-[15px] leading-7 text-[color-mix(in_srgb,var(--canvas)_74%,transparent)]">Supporters pay for the hosting, data and daily checks behind every record and forecast, so they stay free to read, use and cite.</p>
          <div className="mt-7"><GoButton href="#join" inverse>Become a supporter</GoButton></div>
        </div>
      </section>

      <section aria-labelledby="fine-print" className="card px-6 py-8 md:px-12 md:py-10">
        <h2 id="fine-print" className="display text-[clamp(1.4rem,2.2vw,1.9rem)]">The fine print</h2>
        <div className="mt-6 grid gap-8 md:grid-cols-2">
          <FinePrint title="Not a charity">
            <p>Frontier Drift is an independent publisher, <strong>not a registered charity or 501(c)(3) organisation</strong>. Payments are <strong>not tax-deductible</strong> and unlock nothing: everything on the site is free for everyone.</p>
          </FinePrint>
          <FinePrint title="Cancelling a monthly payment">
            <p>A monthly payment renews on the same day each month until you cancel. Write to us from the address you paid with and we&apos;ll cancel it and confirm. You won&apos;t be charged again after we confirm.</p>
          </FinePrint>
          <FinePrint title="Refunds">
            <p>Ask within <strong>{SUPPORT_REFUND_DAYS} days</strong> of a payment for a full refund, no reason needed. It goes back to the card you paid with; your bank may take a few days to show it.</p>
          </FinePrint>
          <FinePrint title="Your data">
            <p>Stripe tells us the amount and date of each payment with the name and email you gave at checkout. Stripe keeps payment records under its own <a href="https://stripe.com/privacy" target="_blank" rel="noopener noreferrer">privacy policy</a>; ours is on the <Link href="/privacy">privacy page</Link>.</p>
          </FinePrint>
        </div>
        <div className="mt-8 border-t border-[var(--hairline)] pt-6 text-[14px] leading-6 text-muted [&_a]:text-link [&_a]:text-ink">
          <ContactLine purpose="Refunds, cancellations and questions about a payment"/>
        </div>
      </section>
    </div>
  </AppShell>;
}
