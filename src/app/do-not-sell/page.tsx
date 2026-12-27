import type {Metadata} from "next";
import Link from "next/link";
import {cookies, headers} from "next/headers";
import {AppShell} from "@/components/layout/app-shell";
import {PageHero} from "@/components/layout/page-hero";
import {JsonLd} from "@/components/frontier/json-ld";
import {OptOutControl} from "@/components/layout/consent";
import {ContactLine, LegalBlock, LegalSiblings} from "@/components/legal/legal-parts";
import {CONSENT_COOKIE, parseConsent} from "@/lib/frontier/consent";
import {LEGAL_UPDATED, gpcRequested} from "@/lib/frontier/legal";
import {pageMetadata} from "@/lib/frontier/seo";
import {sectionGraph} from "@/lib/frontier/structured-data";

export const metadata:Metadata=pageMetadata({title:"Do Not Sell or Share My Personal Information",description:"Frontier Drift sells no personal information. Opt out of the analytics sharing in one step; Global Privacy Control is honoured automatically.",path:"/do-not-sell"});

export default async function DoNotSellPage(){
  const gpc=gpcRequested((await headers()).get("sec-gpc"));
  const saved=parseConsent((await cookies()).get(CONSENT_COOKIE)?.value);
  return <AppShell active="do-not-sell">
    <JsonLd data={sectionGraph("/do-not-sell","WebPage")}/>
    <PageHero tone="blue" eyebrow={`Your privacy choices · updated ${LEGAL_UPDATED}`} title="Do Not Sell or Share My Personal Information"
      lede={<p>We don&apos;t sell personal information, and we never have. There are no ads on the site and no data brokers. The one thing some privacy laws could count as &ldquo;sharing&rdquo; is Google Analytics, and it only runs if you accept it.</p>}/>

    <LegalBlock title="Opt out">
      <p>Opting out turns analytics off in this browser and removes any analytics cookies. You don&apos;t need an account, and we don&apos;t ask for anything to confirm who you are.</p>
      <OptOutControl initial={saved} gpc={gpc}/>
      <p>You can also press Decline in the cookie banner, or use &ldquo;Cookie settings&rdquo; at the bottom of any page to change your choice later.</p>
    </LegalBlock>

    <LegalBlock title="Global Privacy Control">
      <p>If your browser or an extension sends the <a href="https://globalprivacycontrol.org/" rel="noopener noreferrer" target="_blank">Global Privacy Control</a> signal, we treat it as an opt-out: analytics never load and the banner doesn&apos;t ask. This applies to the browser that sends the signal, and stops if you turn the signal off.</p>
    </LegalBlock>

    <LegalBlock title="What could count as sharing">
      <p>When analytics are on, Google Analytics, loaded through Google Tag Manager, receives the pages you visit, your browser and device type, your approximate location and a random cookie id. We use it only to count which pages are read. Your account, if you have one, is never linked to it.</p>
      <p>We don&apos;t collect sensitive personal information (such as health, finances, precise location or government ids), so there is nothing to limit there. The hosts that run the site for us (Vercel, Neon and Resend) process data only to provide their service, which isn&apos;t selling or sharing. The <Link href="/privacy">privacy page</Link> lists everything we keep.</p>
    </LegalBlock>

    <LegalBlock title="Your other rights">
      <p>Depending on where you live, you can ask what we hold about you, ask us to correct or delete it, and get a copy. Signed in, the account page lets you download and delete everything. Someone you authorise can ask on your behalf. We won&apos;t treat you differently for using any of these rights: the site works the same with analytics off.</p>
      <ContactLine purpose="Requests and questions"/>
    </LegalBlock>

    <LegalSiblings current="/do-not-sell"/>
  </AppShell>;
}
