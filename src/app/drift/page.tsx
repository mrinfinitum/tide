import type {CSSProperties} from "react";
import type {Metadata} from "next";
import Image from "next/image";
import Link from "next/link";
import {AppShell} from "@/components/layout/app-shell";
import {PageHero} from "@/components/layout/page-hero";
import {JsonLd} from "@/components/frontier/json-ld";
import {AskDrift} from "@/components/drift/ask-drift";
import {DeskClock} from "@/components/drift/desk-clock";
import {pageMetadata} from "@/lib/frontier/seo";
import {SOCIAL_PROFILES} from "@/lib/frontier/social";
import {sectionGraph} from "@/lib/frontier/structured-data";

export const metadata:Metadata=pageMetadata({title:"Meet Drift",description:"Drift was sent back from 2045 to help you through the AI years. Every time he packs to go home, real AI news keeps him here. Meet the puppet host of Still Not Home.",path:"/drift"});

// The NOW face of the desk clock shows the real year, so the page is rendered per request.
export const dynamic="force-dynamic";

const SHOW=[
  {kicker:"The week in AI",tone:"var(--sea)",title:"Two or three real stories",body:"Each episode takes the week\u2019s real AI news, every story dated and sourced on screen. Each one ends the same way: what it means for you.",stamps:false},
  {kicker:"Not Allowed to Say",tone:"var(--amber)",title:"The man from 2045 dodges 2045",body:"The recurring bit where Drift gets asked about the future and has to wriggle out of it. He nearly slips every time.",stamps:false},
  {kicker:"Drift checks it",tone:"var(--rust)",title:"Now and then, a stamp",body:"When a viral claim about AI needs a verdict, Drift tries it against the official manual and brings down the stamp.",stamps:true},
];

const STAMPS=[
  {label:"Works",tone:"var(--sea)",tilt:"-rotate-6"},
  {label:"Half-true",tone:"var(--amber)",tilt:"rotate-3"},
  {label:"Myth",tone:"var(--rust)",tilt:"-rotate-2"},
];

const FACTS=[
  {title:"He always reads the manual.",body:"\u201CCheck the manual, then press the button.\u201D He trusts official docs over rumours, and takes a wrong instruction personally."},
  {title:"His suitcase is always packed.",body:"It sits on his desk in every episode with a sock hanging out. He is always about to leave. He never quite does."},
  {title:"He\u2019s on your side.",body:"When a claim turns out to be wrong, the person who shared it is never the joke. \u201CLots of people believe this. I did too, for about four minutes.\u201D"},
  {title:"Coffee confuses him.",body:"He\u2019s been here long enough to drink it. Not long enough to understand it."},
  {title:"There\u2019s an envelope on his desk.",body:"Sealed, propped against the clock. He hasn\u2019t opened it. Please don\u2019t ask."},
  {title:"He can\u2019t tell you the future.",body:"Not the big things, not the small things. He has tried. It never goes well."},
];

const RULES=[
  "Every reason Drift stays is real news, shown with its date and source.",
  "He never predicts the future, and a forecast is never passed off as fact.",
  "Nobody in the news is the butt of the joke. The situation is.",
  "No financial advice. Ever.",
  "Labeled every time: Drift is a real puppet. His voice is AI-generated.",
];

const BUILD=[
  {label:"Type",value:"A hand-and-rod TV puppet with a working mouth, performed from below the desk"},
  {label:"Size",value:"18 inches from the waist to the top of his head"},
  {label:"Head",value:"Orange fleece over carved foam, with a white yarn crest swept back like a comet\u2019s tail"},
  {label:"Suit",value:"White fleece with charcoal panels, teal piping and a helmet ring with small teal lights"},
  {label:"Patch",value:"The Frontier Drift mark, embroidered in deep teal on white felt"},
  {label:"Boots",value:"Puffy white moon boots, for the rare full-body shot"},
];

const tone=(color:string)=>({"--kicker":color}) as CSSProperties;

export default function DriftPage(){
  const year=new Date().getFullYear();
  return <AppShell active="drift">
    <JsonLd data={sectionGraph("/drift","WebPage")}/>
    <PageHero tone="amber" eyebrow="Still Not Home · Coming to YouTube" title="Meet Drift. He's still not home."
      lede={<p>Drift was sent back from 2045 with one job: help you get through the AI years. Every time he packs to go home, something real happens in AI, and he has to stay.</p>}
      note={<span>Drift is a real puppet. His voice is AI-generated. The pictures on this page are design renders made with AI, before the puppet is built by hand.</span>}
      visual={<div className="overflow-hidden rounded-[var(--radius-inner)] shadow-[inset_0_0_0_1px_rgba(255,255,255,.1)]">
        <Image src="/images/drift/drift-waist-up.webp" alt="Drift, an orange puppet with a white yarn crest and wide eyes, in a white spacesuit with the Frontier Drift patch, arms up mid-sentence" width={1376} height={768} priority sizes="(min-width: 1024px) 45vw, 100vw" className="h-auto w-full"/>
      </div>}/>

    <section id="show" aria-labelledby="show-title" className="pt-14">
      <p className="eyebrow kicker [--kicker:var(--amber)]">The show</p>
      <h2 id="show-title" className="h-section mt-3 max-w-3xl">Real AI news, from a puppet who reads the manual.</h2>
      <ul className="mt-6 grid gap-2 md:grid-cols-3">
        {SHOW.map((item)=><li key={item.kicker} className="card flex flex-col p-6">
          <p className="eyebrow kicker" style={tone(item.tone)}>{item.kicker}</p>
          <h3 className="section-title mt-3">{item.title}</h3>
          <p className="mt-2 text-sm leading-6 text-muted">{item.body}</p>
          {item.stamps&&<p aria-label="The three stamps: works, half-true and myth" className="mt-auto flex flex-wrap gap-3 pt-5">
            {STAMPS.map((stamp)=><span key={stamp.label} aria-hidden="true" className={`${stamp.tilt} inline-block rounded-md border-2 px-2.5 py-1 text-[12px] font-bold uppercase tracking-[.12em]`} style={{color:stamp.tone,borderColor:stamp.tone}}>{stamp.label}</span>)}
          </p>}
        </li>)}
      </ul>
    </section>

    <section aria-label="Ask Drift, and his desk clock" className="grid gap-2 pt-2 lg:grid-cols-[1.4fr_1fr]">
      <div className="card p-6 md:p-8"><AskDrift/></div>
      <div className="card flex flex-col justify-between gap-6 p-6 md:p-8">
        <div>
          <p className="eyebrow kicker [--kicker:var(--sea)]">On his desk</p>
          <h3 className="section-title mt-3">A clock with two faces.</h3>
          <p className="mt-2 text-sm leading-6 text-muted">One shows now. The other always shows home.</p>
        </div>
        <DeskClock year={year}/>
      </div>
    </section>

    <section aria-labelledby="facts-title" className="pt-14">
      <p className="eyebrow kicker [--kicker:var(--amber)]">Who he is</p>
      <h2 id="facts-title" className="h-section mt-3 max-w-3xl">Six things to know about Drift.</h2>
      <ul className="mt-6 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {FACTS.map((fact,index)=><li key={fact.title} className="card p-6">
          <p className="index-num text-[12px]">{String(index+1).padStart(2,"0")}</p>
          <h3 className="t-title mt-3">{fact.title}</h3>
          <p className="mt-2 text-sm leading-6 text-muted">{fact.body}</p>
        </li>)}
      </ul>
    </section>

    <section aria-labelledby="rules-title" className="pt-14">
      <div className="card grid gap-6 p-6 md:grid-cols-[.8fr_1.2fr] md:p-8">
        <div>
          <p className="eyebrow kicker [--kicker:var(--sea)]">House rules</p>
          <h2 id="rules-title" className="h-section mt-3">The show keeps the site&apos;s rules.</h2>
          <p className="mt-3 text-sm leading-6 text-muted">Drift is a character. The news he reads is not. It meets the same sourcing bar as everything else on Frontier Drift.</p>
        </div>
        <ul className="flex flex-col gap-2">
          {RULES.map((rule)=><li key={rule} className="subcard flex items-start gap-3 px-4 py-3 text-[15px] leading-6 text-ink">
            <span aria-hidden="true" className="marker marker-verified mt-0.5"/>{rule}
          </li>)}
        </ul>
      </div>
    </section>

    <section aria-labelledby="build-title" className="pt-14">
      <p className="eyebrow kicker [--kicker:var(--amber)]">Building Drift</p>
      <h2 id="build-title" className="h-section mt-3 max-w-3xl">A real puppet, made by hand.</h2>
      <figure className="card mt-6 overflow-hidden">
        <Image src="/images/drift/drift-turnaround.webp" alt="Drift from the front, three-quarter, side and back: white spacesuit with charcoal panels, teal piping, a backpack with an antenna, and puffy white moon boots" width={1376} height={768} sizes="(min-width: 1280px) 1200px, 100vw" className="h-auto w-full"/>
        <figcaption className="meta px-5 py-3">Design render, made with AI, of the puppet to be built. Front, three-quarter, side and back.</figcaption>
      </figure>
      <dl className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {BUILD.map((row)=><div key={row.label} className="card p-5">
          <dt className="eyebrow">{row.label}</dt>
          <dd className="mt-2 text-sm leading-6 text-ink">{row.value}</dd>
        </div>)}
      </dl>
    </section>

    <section id="follow" aria-labelledby="follow-title" className="pt-14 pb-4">
      <div className="accent-card rounded-panel p-8 md:p-12">
        <p className="eyebrow !text-white/70">Episode one</p>
        <h2 id="follow-title" className="display mt-3 max-w-2xl text-[clamp(2rem,4vw,3rem)]">He&apos;s about to leave. Something&apos;s about to come up.</h2>
        <p className="mt-4 max-w-xl text-[16px] leading-7 text-white/80">Episode one is in the works. Follow Frontier Drift to catch Drift&apos;s first day on the desk.</p>
        <div className="mt-7 flex flex-wrap gap-2">
          {SOCIAL_PROFILES.map((site)=><a key={site.href} href={site.href} target="_blank" rel="noopener" className="rounded-[var(--radius-control)] bg-white/10 px-4 py-2 text-[14px] font-medium text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,.25)] hover:bg-white/20">
            {site.label}<span className="sr-only"> (opens in a new tab)</span>
          </a>)}
          <Link href="/news" className="rounded-[var(--radius-control)] px-4 py-2 text-[14px] font-medium text-white/85 hover:text-white">The news he&apos;ll be reading {"\u2192"}</Link>
        </div>
      </div>
    </section>
  </AppShell>;
}
