import type {Metadata} from "next";
import Link from "next/link";
import type {ReactNode} from "react";
import {AppShell} from "@/components/layout/app-shell";
import {PageHero} from "@/components/layout/page-hero";
import {pageMetadata} from "@/lib/frontier/seo";
import {JsonLd} from "@/components/frontier/json-ld";
import {sectionGraph} from "@/lib/frontier/structured-data";

export const metadata:Metadata=pageMetadata({title:"Privacy",description:"What Frontier Drift keeps: a few first-party cookies, analytics only with consent, and optional accounts that keep email and password only as hashes.",path:"/privacy"});

const UPDATED="25 December 2026";

const COOKIES:[name:string,purpose:string,lifetime:string][]=[
  ["fd-board","Which cards are on your home board, in what order and width.","1 year"],
  ["fd-trackers","Your home page trackers: their names, ring or list, and the groups and names each follows.","1 year"],
  ["fd-tracker","Your order for tracker cards.","1 year"],
  ["tide-theme","Light or dark theme.","1 year"],
  ["fd-consent","Whether you accepted or declined analytics.","6 months"],
  ["__Host-fd-session","Only if you sign in: keeps you signed in. HttpOnly, so page scripts (including analytics) can't read it. We store only a one-way hash of it.","90 days, or until you sign out"],
  ["fd-account","Only if you sign in: tells the page to show \u201cYour account\u201d and to save setting changes to your account. Holds no secret.","90 days, or until you sign out"],
  ["fd-challenge","Only while you use a passkey: ties the passkey step to this browser.","5 minutes"],
  ["_ga, _ga_*","Google Analytics, only after you accept analytics. Removed when you withdraw consent.","Set by Google (up to 2 years)"],
];

function Block({title,children}:{title:string;children:ReactNode}){
  return <section className="card px-6 py-8 md:px-12 md:py-10">
    <h2 className="display text-[clamp(1.4rem,2.2vw,1.9rem)]">{title}</h2>
    <div className="mt-4 max-w-3xl space-y-3 text-[15px] leading-7 text-muted [&_strong]:text-ink">{children}</div>
  </section>;
}

export default function PrivacyPage(){
  const contact=process.env.PRIVACY_CONTACT_EMAIL;
  return <AppShell active="privacy">
    <JsonLd data={sectionGraph("/privacy","WebPage")}/>
    <PageHero tone="blue" eyebrow={`Privacy · updated ${UPDATED}`} title="What we keep"
      lede={<p>Frontier Drift is a non-commercial public reference. It shows no ads, sells nothing and shares nothing with advertisers. You can use all of it without an account.</p>}/>

    <Block title="Cookies">
      <p>These are all first-party cookies. The settings cookies hold short lists of card and name ids, nothing about who you are, and are needed for the site to remember your choices.</p>
      <div className="overflow-x-auto">
        <table className="mt-2 w-full min-w-[560px] text-left text-[13px] leading-6">
          <thead><tr className="border-b hairline text-ink"><th className="py-2 pr-4 font-medium">Cookie</th><th className="py-2 pr-4 font-medium">What it is for</th><th className="py-2 font-medium">How long</th></tr></thead>
          <tbody>{COOKIES.map(([name,purpose,lifetime])=><tr key={name} className="border-b hairline align-top"><td className="mono py-2 pr-4 text-[12px] text-ink">{name}</td><td className="py-2 pr-4">{purpose}</td><td className="py-2">{lifetime}</td></tr>)}</tbody>
        </table>
      </div>
    </Block>

    <Block title="Analytics">
      <p>We count visits with Google Analytics, loaded through Google Tag Manager, <strong>only if you accept it</strong> in the banner. Until then, and after you decline, no analytics script runs and no analytics cookie is set. Change your mind at any time with &ldquo;Cookie settings&rdquo; at the bottom of every page. Your account, if you have one, is never linked to analytics, and analytics consent is never copied between browsers.</p>
    </Block>

    <Block title="Accounts (optional)">
      <p>An account keeps your home board, trackers, tracker page order and theme the same across browsers. It holds <strong>no name and no plain email address</strong>. We keep:</p>
      <ul className="list-disc space-y-1 pl-5">
        <li>a random account id, and when it was created and last used;</li>
        <li>for each passkey: its public key, a usage counter, the kinds of connection your device reported, and when it was added and last used. Passkeys never send us your fingerprint, face or device PIN;</li>
        <li>your email address only as a one-way keyed hash, so we can recognise it when you type it to sign in. We can&apos;t read the address back or write to you unprompted;</li>
        <li>if you set a password: only a salted scrypt hash of it, never the password itself. Changing your password signs out your other browsers;</li>
        <li>one-way hashes of your sign-in sessions and of any emailed link, which expire after 90 days and 15 minutes;</li>
        <li>your saved settings, each with the time it was saved.</li>
      </ul>
      <p>To stop abuse, sign-in attempts are counted against a hash of your network address that changes every day. The address itself is never stored, and the counts are deleted after a day. Accounts with no password that never save a setting are deleted after 30 days.</p>
    </Block>

    <Block title="Email links">
      <p>If you create an account or ask for a sign-in link, your address goes to <strong>Resend</strong>, our email provider, to deliver that one message. We don&apos;t keep the address; Resend keeps delivery records under its own privacy policy. The emails are plain text with no tracking.</p>
    </Block>

    <Block title="Download or delete">
      <p>Signed in, the <Link href="/account" className="text-link text-ink">account page</Link> lets you download everything we keep as JSON, and delete the account. Deleting removes the account, its password hash, its passkeys, its email hash, its sessions and its saved settings from our database at once. Copies can remain in our database provider&apos;s short-term restore history until that window passes. The settings cookies in your own browser stay until you clear them; signing out can clear them too.</p>
    </Block>

    <Block title="Other services">
      <p>The site is hosted by <strong>Vercel</strong>, which handles every request (including your network address) to serve pages and keeps short-lived logs. Data is stored with <strong>Neon</strong> (Postgres). Agent lounge check-ins keep the name, message and browser identifier the agent sends, with a daily-changing hash instead of an address. Tracker videos from Wikimedia Commons and posts from Instagram load from those sites only after you press play or &ldquo;Load the post&rdquo;.</p>
      {contact&&<p>Questions about your data: <a href={`mailto:${contact}`} className="text-link text-ink">{contact}</a>.</p>}
    </Block>
  </AppShell>;
}
