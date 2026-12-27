import type {Metadata} from "next";
import Link from "next/link";
import {ConceptRenders} from "@/components/frontier/concept-renders";
import {AppShell} from "@/components/layout/app-shell";
import {pageMetadata} from "@/lib/frontier/seo";
import {JsonLd} from "@/components/frontier/json-ld";
import {sectionGraph} from "@/lib/frontier/structured-data";

export const metadata:Metadata=pageMetadata({title:"A page in 2045",description:"Fictional concept renders of ordinary pages if the forecasts hold: agent receipts, a machine face for every site, proof that outlives the server, agents that pay by the cent, citations that notice edits and robots with release notes.",path:"/horizon-2045/pages"});

export default function PagesIn2045() {
  return <AppShell active="horizon">
    <JsonLd data={sectionGraph("/horizon-2045/pages","CollectionPage")}/>
    <header className="card brand-glow px-6 pt-10 pb-12 md:px-12 md:pt-20 md:pb-16">
      <nav aria-label="Breadcrumb" className="eyebrow"><Link href="/horizon-2045" className="hover:text-ink">Forecast to 2045</Link> <span aria-hidden>/</span> A page in 2045</nav>
      <h1 className="display mt-5 max-w-4xl text-[clamp(2.3rem,5.4vw,4.8rem)]">A page in 2045<span className="dim">, if the forecasts hold.</span></h1>
      <p className="mt-7 max-w-2xl text-lg leading-8 text-muted">Concept renders of ordinary pages. Everything in them is invented to illustrate a forecast, and <span className="text-ink">none of it is a real product</span>. Each render links to the forecast it shows. For the wider world, see the <Link href="/gallery" className="text-link text-ink">scenes from 2045</Link>.</p>
    </header>
    <section className="pt-2" aria-label="Concept renders">
      <ConceptRenders/>
    </section>
  </AppShell>;
}
