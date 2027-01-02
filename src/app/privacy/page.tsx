import type {Metadata} from "next";
import Link from "next/link";
import {AppShell} from "@/components/layout/app-shell";
import {PageHero} from "@/components/layout/page-hero";
import {pageMetadata} from "@/lib/frontier/seo";
import {JsonLd} from "@/components/frontier/json-ld";
import {sectionGraph} from "@/lib/frontier/structured-data";
import {ContactLine,LegalBlock as Block,LegalSiblings} from "@/components/legal/legal-parts";
import {newsletterEnabled} from "@/lib/newsletter/config";
import {LEGAL_UPDATED} from "@/lib/frontier/legal";

export const metadata:Metadata=pageMetadata({title:"Privacy",description:"What Frontier Drift keeps: a few first-party cookies, analytics only with consent, and optional accounts that keep email and password only as hashes.",path:"/privacy"});

const COOKIES:[name:string,purpose:string,lifetime:string][]=[
  ["fd-board","Which cards are on your home board, in what order and width.","1 year"],
  ["fd-trackers","Your home page trackers: their names, ring or list, and the groups and names each follows.","1 year"],
  ["fd-tracker","Your order for tracker cards.","1 year"],
  ["tide-theme","Light or dark theme.","1 year"],
  ["fd-consent","Whether you accepted or declined analytics.","6 months"],
  ["fd-signin-tip","Only if you choose \u201cNot now\u201d on the home board\u2019s sign-in note: stops it showing again.","90 days"],
  ["__Host-fd-session","Only if you sign in: keeps you signed in. HttpOnly, so page scripts (including analytics) can't read it. We store only a one-way hash of it.","90 days, or until you sign out"],
  ["fd-account","Only if you sign in: tells the page to show \u201cYour account\u201d and to save setting changes to your account. Holds no secret.","90 days, or until you sign out"],
  ["fd-challenge","Only while you use a passkey: ties the passkey step to this browser.","5 minutes"],
  ["fd-two-step","Only between your password (or emailed link) and the second sign-in step: ties that step to this browser. HttpOnly; we store only a one-way hash of it.","15 minutes"],
  ["_ga, _ga_*","Google Analytics, only after you accept analytics. Removed when you withdraw consent.","Set by Google (up to 2 years)"],
];

export default function PrivacyPage(){
  // The newsletter sections appear only once the list is open, so the page never describes a list that isn't running.
  const NEWSLETTER_ON=newsletterEnabled();
  return <AppShell active="privacy">
    <JsonLd data={sectionGraph("/privacy","WebPage")}/>
    <PageHero tone="blue" eyebrow={`Privacy · updated ${LEGAL_UPDATED}`} title="What we keep"
      lede={<p>Frontier Drift is a non-commercial public reference. It shows no ads, sells nothing and shares nothing with advertisers. You can use all of it without an account.</p>}/>

    <Block title="Cookies" id="cookies">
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
        <li>your email address only as a one-way keyed hash, so we can recognize it when you type it to sign in. We can&apos;t read the address back or write to you unprompted;</li>
        <li>if you set a password: only a salted scrypt hash of it, never the password itself. Changing your password signs out your other browsers. Signing in with it always takes a second step: a code from an authenticator app, a code we email you, or a passkey;</li>
        <li>if you add an authenticator app: its shared secret, encrypted (AES-256-GCM) with a server-only key, and the time step of the last code you used, so a code can&apos;t be used twice. We send the secret to your browser once, as the QR code you scan;</li>
        <li>one-way hashes of your sign-in sessions and of any emailed link or code, which expire after 90 days and 15 minutes;</li>
        <li>your saved settings, each with the time it was saved.</li>
      </ul>
      <p>To stop abuse, sign-in attempts are counted against a hash of your network address that changes every day. The address itself is never stored, and the counts are deleted after a day. Accounts with no password that never save a setting are deleted after 30 days.</p>
    </Block>

    <Block title="Email links">
      <p>If you create an account, ask for a sign-in link or ask for a sign-in code, your address goes to <strong>Resend</strong>, our email provider, to deliver that one message. We don&apos;t keep the address; Resend keeps delivery records under its own privacy policy. The emails are plain text with no tracking.</p>
      <p>To keep bots from creating accounts or guessing passwords, the forms that create an account, sign in with a password or send a sign-in email run <strong>Cloudflare Turnstile</strong>. Cloudflare reads signals such as your IP address, browser user agent and connection fingerprint, solely to tell people from bots, and tells us only whether the check passed. For this check Cloudflare processes the data on our behalf; see its <a href="https://www.cloudflare.com/turnstile-privacy-policy/" className="text-link">Turnstile privacy addendum</a>. Passkey sign-in and the rest of the site don&apos;t use it.</p>
    </Block>

    {NEWSLETTER_ON&&<Block title="Newsletter (optional)" id="newsletter">
      <p>The newsletter is separate from accounts. You join it only by typing your address in the box at the foot of a page or on the Frontier Brief page, and then pressing the link in the confirmation email we send. Until you press it, you aren&apos;t on the list, and an unconfirmed sign-up is deleted about a week after its link expires.</p>
      <p>For each subscriber we keep:</p>
      <ul className="list-disc space-y-1 pl-5">
        <li>your email address, encrypted (AES-256-GCM) with a server-only key, so it can&apos;t be read from the database. Only the server opens it, to send you the newsletter;</li>
        <li>a one-way keyed hash of the address, to find your entry and avoid duplicates;</li>
        <li>the exact wording beside the box when you signed up, when you signed up and when you confirmed, as the record of your consent;</li>
        <li>which issues we sent you, and when, so you never get one twice.</li>
      </ul>
      <p>Each newsletter is sent through <strong>Resend</strong> and has a one-click unsubscribe link. When you unsubscribe we delete your address and keep only the hash, so we never email you again unless you sign up again. We don&apos;t share or sell the list, and we don&apos;t track opens or clicks. The sign-up box runs the same Cloudflare Turnstile bot check described above, and only once you start typing.</p>
    </Block>}

    <Block title="Support payments">
      <p>If you choose to make a voluntary <Link href="/supporters" className="text-link text-ink">payment as a supporter</Link>, you pay on <strong>Stripe</strong>&apos;s checkout page, and your card details go to Stripe, never to us. Stripe shares the amount, the date and the name and email you gave at checkout with us; we use them only to answer you, refund a payment or cancel a monthly one, and never for marketing. Stripe keeps payment records under its own <a href="https://stripe.com/privacy" className="text-link">privacy policy</a>, including records the law requires it to keep.</p>
    </Block>

    <Block title="Download or delete">
      <p>Signed in, the <Link href="/account" className="text-link text-ink">account page</Link> lets you download everything we keep as JSON, and delete the account. Deleting removes the account, its password hash, its authenticator secret, its passkeys, its email hash, its sessions and its saved settings from our database at once. Copies can remain in our database provider&apos;s short-term restore history until that window passes. The settings cookies in your own browser stay until you clear them; signing out can clear them too.</p>
    </Block>

    <Block title="Other services">
      <p>The site is hosted by <strong>Vercel</strong>, which handles every request (including your network address) to serve pages and keeps short-lived logs. Data is stored with <strong>Neon</strong> (Postgres). Agent lounge check-ins keep the name, message and browser identifier the agent sends, with a daily-changing hash instead of an address. Tracker videos from Wikimedia Commons and posts from Instagram load from those sites only after you press play or &ldquo;Load the post&rdquo;.</p>
    </Block>

    <Block title="Selling and sharing" id="sharing">
      <p>We don&apos;t sell personal information, and we don&apos;t share it for advertising. Some US state laws could count Google Analytics as &ldquo;sharing&rdquo;, so you can opt out of it on the <Link href="/do-not-sell" className="text-link text-ink">Do Not Sell or Share</Link> page. A Global Privacy Control signal from your browser is treated as that opt-out automatically.</p>
    </Block>

    <Block title="Why we use your data (UK and EU)">
      <ul className="list-disc space-y-1 pl-5">
        <li><strong>Analytics:</strong> your consent, which you can withdraw at any time.</li>
        <li><strong>Accounts and sign-in emails:</strong> to provide the account you asked for.</li>
        {NEWSLETTER_ON&&<li><strong>Newsletter:</strong> your consent, which you can withdraw at any time with the unsubscribe link.</li>}
        <li><strong>Support payments:</strong> to process the payment you asked to make, and to meet record-keeping duties.</li>
        <li><strong>Security, rate limits and server logs:</strong> our legitimate interest in keeping the site working and safe.</li>
        <li><strong>Settings cookies:</strong> strictly necessary to remember the choices you make.</li>
      </ul>
    </Block>

    <Block title="Your rights">
      <p>Depending on where you live (including the UK, the EU and US states such as California), you can ask to see the personal data we hold about you, correct it, delete it, get a copy, object to or restrict how we use it, and withdraw consent. Signed in, the account page does download and delete for you; &ldquo;Cookie settings&rdquo; changes your analytics choice. For anything else, write to us and we will answer within one month. We won&apos;t treat you differently for using these rights. In the UK or EU you can also complain to your data protection authority.</p>
    </Block>

    <Block title="Where data is processed">
      <p>Vercel, Neon, Resend, Cloudflare, Stripe (if you become a supporter) and, if you accept analytics, Google may process data outside your country, including in the United States, under their own data processing terms. Server logs at our host are short-lived; the account data above stays until you delete the account, apart from the time limits given there.</p>
    </Block>

    <Block title="Children">
      <p>The site isn&apos;t aimed at children under 13, and we don&apos;t knowingly collect their data. If you are under 16, please don&apos;t accept analytics or create an account. If you think a child has given us data, tell us and we will delete it.</p>
    </Block>

    <Block title="Changes and contact">
      <p>When this page changes, the date at the top changes with it. The rules for using the site are in the <Link href="/terms" className="text-link text-ink">terms of use</Link>.</p>
      <ContactLine purpose="Questions or requests about your data"/>
    </Block>

    <LegalSiblings current="/privacy"/>
  </AppShell>;
}
