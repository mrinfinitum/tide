import type {Metadata} from "next";
import Link from "next/link";
import {AppShell} from "@/components/layout/app-shell";
import {PageHero} from "@/components/layout/page-hero";
import {JsonLd} from "@/components/frontier/json-ld";
import {ContactLine, LegalBlock} from "@/components/legal/legal-parts";
import {LEGAL_UPDATED} from "@/lib/frontier/legal";
import {SUPPORT_REFUND_DAYS, supportLinks} from "@/lib/frontier/support";
import {pageMetadata} from "@/lib/frontier/seo";
import {sectionGraph} from "@/lib/frontier/structured-data";

export const metadata: Metadata = pageMetadata({title: "Support Frontier Drift", description: "How to support Frontier Drift, the free and independent technology risk reference: voluntary one-time or monthly payments through Stripe, what they pay for, refunds and cancellations.", path: "/support"});

/** An external link to Stripe's checkout, marked as leaving the site. */
function PayButton({href, children}: {href: string; children: React.ReactNode}) {
  return <a href={href} target="_blank" rel="noopener noreferrer" className="pill pill-active inline-flex items-center gap-2">
    {children}
    <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden><path d="M6 3h7v7M13 3 4 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
    <span className="sr-only">(opens Stripe checkout in a new tab)</span>
  </a>;
}

export default function SupportPage() {
  const {oneTime, monthly} = supportLinks();
  const open = Boolean(oneTime || monthly);
  return <AppShell active="support">
    <JsonLd data={sectionGraph("/support", "WebPage")}/>
    <PageHero tone="blue" eyebrow={`Support · updated ${LEGAL_UPDATED}`} title="Support Frontier Drift"
      lede={<p>Frontier Drift is free to read and use, with no ads and no paywall. If you find it useful, you can help pay for it. Support is entirely voluntary: it doesn&apos;t unlock anything, and everything on the site stays free for everyone.</p>}/>

    <LegalBlock title="Make a payment" id="pay">
      {open ? <>
        <p>Payments are handled by <strong>Stripe</strong>. The button takes you to Stripe&apos;s secure checkout page, which shows the amount before you pay. Nothing is charged until you confirm there.</p>
        <div className="flex flex-wrap gap-3 pt-2">
          {oneTime && <PayButton href={oneTime}>Give once</PayButton>}
          {monthly && <PayButton href={monthly}>Give monthly</PayButton>}
        </div>
      </> : <p>Payments aren&apos;t open yet. When they are, the buttons will appear here and lead to Stripe&apos;s secure checkout. Until then, the free ways to help below make just as much difference.</p>}
    </LegalBlock>

    <LegalBlock title="What it pays for">
      <p>Running the site costs money every month: hosting, the database that keeps every observation with its source and time, the jobs that collect and check news and data each day, and the email service for sign-in links. Support goes towards those costs and the time spent checking sources and correcting records.</p>
      <p>Support never buys influence. Payers get no say over what is recorded, how stories are tagged or how the threat index is scored, and the methods stay public on the <Link href="/taxonomy">taxonomy</Link> and <Link href="/threat">threat index</Link> pages.</p>
    </LegalBlock>

    <LegalBlock title="Not a donation to a charity">
      <p>Frontier Drift is an independent publisher, <strong>not a registered charity or 501(c)(3) organisation</strong>. Support payments are <strong>not tax-deductible</strong>, and you won&apos;t receive a donation receipt for tax purposes. Stripe emails a payment receipt for your records.</p>
    </LegalBlock>

    <LegalBlock title="Monthly payments and cancelling">
      <p>A monthly payment renews on the same day each month until you cancel. To cancel, write to us from the address you paid with (see Contact below) and we&apos;ll cancel it and confirm. You won&apos;t be charged again after we confirm.</p>
    </LegalBlock>

    <LegalBlock title="Refunds" id="refunds">
      <p>If you paid by mistake, paid the wrong amount or simply change your mind, ask within <strong>{SUPPORT_REFUND_DAYS} days</strong> of the payment and we&apos;ll refund it in full, no reason needed. Refunds go back to the card you paid with; your bank may take a few days to show it.</p>
    </LegalBlock>

    <LegalBlock title="Your data">
      <p>Your card details go to Stripe, never to this site. Stripe tells us the amount and date of each payment with the name and email you gave at checkout, and we use them only to answer you, issue refunds and cancel monthly payments. We don&apos;t add you to any mailing list. Stripe keeps payment records under its own <a href="https://stripe.com/privacy" target="_blank" rel="noopener noreferrer">privacy policy</a>; ours is on the <Link href="/privacy">privacy page</Link>.</p>
    </LegalBlock>

    <LegalBlock title="Free ways to help">
      <ul>
        <li>Share a record, a forecast or the threat index with someone who would find it useful.</li>
        <li>Tell us about an error or a missing source, so we can correct it.</li>
        <li>Cite Frontier Drift with a link when you use its data, as the <Link href="/terms">terms</Link> describe.</li>
      </ul>
    </LegalBlock>

    <LegalBlock title="Contact">
      <ContactLine purpose="Refunds, cancellations and questions about a payment"/>
    </LegalBlock>
  </AppShell>;
}
