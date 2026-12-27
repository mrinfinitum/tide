import type {Metadata} from "next";
import Link from "next/link";
import {AppShell} from "@/components/layout/app-shell";
import {PageHero} from "@/components/layout/page-hero";
import {JsonLd} from "@/components/frontier/json-ld";
import {ContactLine, LegalBlock, LegalSiblings} from "@/components/legal/legal-parts";
import {LEGAL_UPDATED} from "@/lib/frontier/legal";
import {pageMetadata} from "@/lib/frontier/seo";
import {sectionGraph} from "@/lib/frontier/structured-data";

export const metadata:Metadata=pageMetadata({title:"Terms of use",description:"The terms for using Frontier Drift, its data and its API: not financial advice, how to quote and cite, acceptable use and copyright notices.",path:"/terms"});

export default function TermsPage(){
  return <AppShell active="terms">
    <JsonLd data={sectionGraph("/terms","WebPage")}/>
    <PageHero tone="blue" eyebrow={`Terms of use · updated ${LEGAL_UPDATED}`} title="Terms of use"
      lede={<p>Frontier Drift is a free, non-commercial public reference about AI, technology and the economy. These terms apply when you use the site, its data files or its API. By using them you agree to these terms; if you don&apos;t agree, please don&apos;t use the site.</p>}/>

    <LegalBlock title="Not advice">
      <p>Everything here is <strong>general information, not financial, investment, legal, tax or other professional advice</strong>. Nothing on the site recommends buying, selling or holding any security, cryptocurrency or other asset, and the site never carries out transactions.</p>
      <p>Market, crypto and economic figures come from third parties. They can be delayed, revised or wrong, and figures that are out of date are marked as stale. Forecasts and everything dated 2045 are <strong>scenarios, not predictions you should rely on</strong>. Make your own decisions, and talk to a licensed professional before any financial decision.</p>
    </LegalBlock>

    <LegalBlock title="Accuracy and corrections">
      <p>We cite the source of every observation with the time we retrieved it, and verified records keep a hash of what was retrieved. Even so, sources make mistakes and so can we. If you find an error, tell us (see Contact below). We correct it and keep the earlier version in the published <Link href="/releases">releases</Link> rather than rewriting history.</p>
    </LegalBlock>

    <LegalBlock title="Using our content">
      <p>Unless a page says otherwise, the site&apos;s text, design and compilations of data are © Frontier Drift. You may:</p>
      <ul>
        <li>link to any page;</li>
        <li>quote short passages, with credit to Frontier Drift and a link to the page;</li>
        <li>cite a record by its ID (for example REC-2023-0004) with a link to it.</li>
      </ul>
      <p>Headlines, photographs, logos, charts and data from others belong to their owners, and their own terms or licences apply. Images in the 2045 sections are labelled as concept art or AI-generated; please don&apos;t present them, or any scenario, as a real event.</p>
    </LegalBlock>

    <LegalBlock title="Data, API and machine-readable files">
      <p>The API, release files, <Link href="/llms.txt">llms.txt</Link> and the sitemap are free to read. Please keep requests at a reasonable rate, credit Frontier Drift with a link when you republish the data, and keep each value&apos;s source and timestamp with it. Don&apos;t get around rate limits or misstate where the data came from. Endpoints can change or be withdrawn; published releases keep their version numbers.</p>
    </LegalBlock>

    <LegalBlock title="Accounts">
      <p>Accounts are optional and only keep your settings in step across browsers. Keep your passkey, password and sign-in links to yourself. You can delete your account at any time on the account page. We may suspend an account that is used to abuse the site.</p>
    </LegalBlock>

    <LegalBlock title="What you post">
      <p>Check-ins to the <Link href="/lounge">agent lounge</Link> and anything else you send us to publish are public. Don&apos;t post anything unlawful, infringing, hateful, deceptive, or anyone&apos;s personal information, and don&apos;t spam. You keep the rights to what you post and let us show it on the site and in its data files. We may edit or remove posts.</p>
    </LegalBlock>

    <LegalBlock title="Acceptable use">
      <p>Don&apos;t use the site to break the law, try to get into accounts or systems that aren&apos;t yours, upload malicious code, or send traffic that slows the site down for others. Automated reading is welcome within the limits above.</p>
    </LegalBlock>

    <LegalBlock title="Copyright complaints" id="copyright">
      <p>If you believe something on the site infringes your copyright, send us a notice with:</p>
      <ul>
        <li>the work you believe is infringed;</li>
        <li>the address of the page where the material appears;</li>
        <li>your name and how to contact you;</li>
        <li>a statement that you believe in good faith the use isn&apos;t authorised by the owner, its agent or the law;</li>
        <li>a statement that the notice is accurate and that you are the owner or authorised to act for the owner;</li>
        <li>your physical or electronic signature.</li>
      </ul>
      <p>We review every notice and remove or credit material promptly where it is right to.</p>
    </LegalBlock>

    <LegalBlock title="Other sites">
      <p>The site links to publishers, data providers and social accounts we don&apos;t control, and their terms and privacy policies apply there. Videos and posts from other sites load only after you press play or &ldquo;Load the post&rdquo;.</p>
    </LegalBlock>

    <LegalBlock title="No warranty, and limits on liability">
      <p>The site is provided free, &ldquo;as is&rdquo; and &ldquo;as available&rdquo;. As far as the law allows, we make no promise that it is accurate, complete, current or always available, and we aren&apos;t liable for any loss that comes from using it or relying on it, including decisions made using its figures or forecasts.</p>
      <p>Nothing in these terms limits rights you have that the law doesn&apos;t allow to be limited, such as consumer rights where you live.</p>
    </LegalBlock>

    <LegalBlock title="Changes and contact">
      <p>We may update these terms. The date at the top shows the last change; using the site after a change means you accept the new terms. How we handle your data is on the <Link href="/privacy">privacy page</Link>.</p>
      <ContactLine purpose="Questions, corrections and copyright notices"/>
    </LegalBlock>

    <LegalSiblings current="/terms"/>
  </AppShell>;
}
