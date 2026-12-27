import type {Metadata} from "next";
import {AppShell} from "@/components/layout/app-shell";
import {PageHero} from "@/components/layout/page-hero";
import {JsonLd} from "@/components/frontier/json-ld";
import {ContactLine, LegalBlock, LegalSiblings} from "@/components/legal/legal-parts";
import {LEGAL_UPDATED} from "@/lib/frontier/legal";
import {pageMetadata} from "@/lib/frontier/seo";
import {sectionGraph} from "@/lib/frontier/structured-data";

export const metadata:Metadata=pageMetadata({title:"Accessibility",description:"What Frontier Drift does for keyboard, screen reader and reduced-motion users, the gaps we know about, and how to report a barrier.",path:"/accessibility"});

export default function AccessibilityPage(){
  return <AppShell active="accessibility">
    <JsonLd data={sectionGraph("/accessibility","WebPage")}/>
    <PageHero tone="blue" eyebrow={`Accessibility · updated ${LEGAL_UPDATED}`} title="Accessibility"
      lede={<p>We want everyone to be able to read and use Frontier Drift. We aim for the Web Content Accessibility Guidelines (WCAG) 2.2 at level AA. The site hasn&apos;t had an independent audit yet, so we don&apos;t claim full conformance.</p>}/>

    <LegalBlock title="What the site does">
      <ul>
        <li>A &ldquo;Skip to content&rdquo; link is the first thing a keyboard reaches on every page.</li>
        <li>The phone menu can be closed with Escape, and focus goes back to the button that opened it.</li>
        <li>If your device asks for reduced motion, page animations, card movements and the sliding header are turned off.</li>
        <li>Light and dark themes, with the choice remembered.</li>
        <li>Scores and levels are written as words or numbers next to their colours, so colour is never the only signal.</li>
        <li>Pages use headings, landmarks and labelled controls so screen readers can move around them.</li>
      </ul>
    </LegalBlock>

    <LegalBlock title="Known gaps">
      <ul>
        <li>Some charts and dials show a summary in text but not every data point. The underlying data is in the API and release files.</li>
        <li>Videos and posts embedded from other sites follow those sites&apos; accessibility, which we don&apos;t control.</li>
        <li>Headlines and images from publishers keep the publisher&apos;s own wording and descriptions.</li>
      </ul>
    </LegalBlock>

    <LegalBlock title="Report a barrier">
      <p>If something on the site is hard or impossible for you to use, please tell us which page, what you were trying to do, and the browser or assistive technology you use. We&apos;ll fix it or get you the information another way.</p>
      <ContactLine purpose="Report a barrier"/>
    </LegalBlock>

    <LegalSiblings current="/accessibility"/>
  </AppShell>;
}
