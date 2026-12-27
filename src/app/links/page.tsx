import type {Metadata} from "next";
import Link from "next/link";
import {LogoMark} from "@/components/brand/logo";
import {JsonLd} from "@/components/frontier/json-ld";
import {ThemeToggle} from "@/components/layout/theme-toggle";
import {pageMetadata} from "@/lib/frontier/seo";
import {sectionGraph} from "@/lib/frontier/structured-data";

// The "link in bio" page that the Instagram and X profiles point to. Static links only: no live numbers, no
// scripts of its own. It stands alone rather than inside AppShell so a phone sees the links first, with no nav.
export const metadata:Metadata=pageMetadata({title:"Links",description:"Frontier Drift in one place: the live AI threat index, the tracker, verified AI incident records, forecasts to 2045, the 2045 gallery and the news.",path:"/links"});

const PAGES:{label:string;href:string;note:string}[]=[
  {label:"Live AI Threat Index",href:"/threat",note:"A daily index; every score traces to its stories"},
  {label:"Who\u2019s in the AI headlines",href:"/tracker",note:"The tracker: companies, people and models in this week\u2019s news"},
  {label:"Verified AI incident records",href:"/records",note:"Each with its sources, retrieval times and hashes"},
  {label:"Forecasts to 2045",href:"/horizon-2045",note:"Four chapters, each with what would prove it wrong"},
  {label:"2045 concept gallery",href:"/gallery",note:"Every image prompt published"},
  {label:"News",href:"/news",note:"The stories behind the threat index"},
];

const SOCIAL:{label:string;href:string}[]=[
  {label:"Instagram",href:"https://www.instagram.com/frontier.drift/"},
  {label:"X",href:"https://x.com/frontier_drift"},
];

function Arrow(){
  return <span aria-hidden="true" className="shrink-0 text-[18px] text-muted transition-transform group-hover:translate-x-0.5">{"\u2192"}</span>;
}

export default function LinksPage(){
  return <div className="mx-auto flex min-h-screen w-full max-w-md flex-col px-4 pt-6 pb-10">
    <JsonLd data={sectionGraph("/links","WebPage")}/>
    <div className="flex justify-end"><ThemeToggle/></div>

    <header className="mt-2 flex flex-col items-center text-center">
      <Link href="/" aria-label="Frontier Drift, observatory home" className="flex flex-col items-center gap-3">
        <LogoMark size={56}/>
        <span className="text-[17px] font-medium tracking-[-.03em] text-ink">Frontier Drift</span>
      </Link>
      <h1 className="display mt-6 text-[clamp(2rem,8vw,2.6rem)]">Technology risk, on the record.</h1>
      <p className="mt-3 text-[15px] leading-6 text-pretty text-muted">Verified AI incidents with hashed sources, a live AI threat index, and forecasts to 2045.</p>
    </header>

    <main id="main" className="mt-8 flex flex-col gap-2">
      <nav aria-label="Frontier Drift pages" className="flex flex-col gap-2">
        {PAGES.map((page)=><Link key={page.href} href={page.href} className="card group flex min-h-16 items-center justify-between gap-4 px-5 py-4">
          <span className="min-w-0">
            <span className="block text-[17px] font-medium leading-6 text-ink">{page.label}</span>
            <span className="mt-0.5 block text-[13px] leading-5 text-muted">{page.note}</span>
          </span>
          <Arrow/>
        </Link>)}
      </nav>

      <section aria-labelledby="follow" className="mt-6">
        <h2 id="follow" className="eyebrow text-center">Follow</h2>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {SOCIAL.map((site)=><a key={site.href} href={site.href} target="_blank" rel="noopener" className="card flex min-h-14 items-center justify-center gap-2 px-4 py-3 text-[16px] font-medium text-ink">
            {site.label}<span className="sr-only"> (opens in a new tab)</span>
          </a>)}
        </div>
      </section>
    </main>

    <footer className="mt-auto pt-10 text-center text-[12px] text-muted">
      <Link href="/" className="hover:text-ink">frontierdrift.org</Link>
    </footer>
  </div>;
}
