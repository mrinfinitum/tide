import type {Metadata} from "next";
import Link from "next/link";
import {AppShell} from "@/components/layout/app-shell";
import {PageHero} from "@/components/layout/page-hero";
import {SectionHeading} from "@/components/ui/section-heading";
import {NewsDeskLink} from "@/components/news/news-desk-link";
import {ToolDirectory} from "@/components/arts/tool-directory";
import {ArtsRing} from "@/components/arts/arts-ring";
import {ARTS_CHECKED_AT,ARTS_TOOLS} from "@/lib/arts/tools";
import {pageMetadata} from "@/lib/frontier/seo";
import {JsonLd} from "@/components/frontier/json-ld";
import {sectionGraph} from "@/lib/frontier/structured-data";

export const metadata:Metadata=pageMetadata({title:"Arts and generative AI",description:"Image, video, music and voice generators, from Midjourney, Adobe Firefly and Flux to Runway, Kling, Veo, Suno and ElevenLabs: who makes each, and links to their public examples.",path:"/arts"});

export const dynamic="force-dynamic";

export default async function ArtsPage(){
  const now=new Date();
  const live=ARTS_TOOLS.filter((tool)=>!tool.discontinued);
  const listed=ARTS_TOOLS.filter((tool)=>tool.listing);
  const closed=ARTS_TOOLS.filter((tool)=>tool.discontinued);
  const checked=new Date(`${ARTS_CHECKED_AT}T00:00:00Z`).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});
  return <AppShell active="arts">
    <JsonLd data={sectionGraph("/arts","WebPage")}/>
    <PageHero tone="violet" eyebrow="Live signals · Generative media" title="Arts and generative AI"
      lede={<p>The tools that make images, video, music and voices, and who makes them. Each tool links to its maker&apos;s own public examples, so you see the work where it is published.</p>}
      stats={[{value:String(live.length),label:"Tools tracked"},{value:String(listed.length),label:"With a listed parent"},{value:String(closed.length),label:closed.length===1?`Shut down: ${closed[0].name}`:"Shut down"}]}
      note={<span>Links, listings and notices checked {checked}. Nothing made with these tools is copied onto this site.</span>}
      visual={<ArtsRing/>}/>

    <NewsDeskLink href="/news?topic=arts" topic="Arts" label="Arts news"/>

    <section aria-labelledby="arts-tools" className="pt-12">
      <SectionHeading eyebrow="Who makes what" title="The tools" aside={<Link href="/tracker" className="pill pill-sm shrink-0 text-muted hover:text-ink">Tracker →</Link>}/>
      <p className="mb-6 max-w-3xl px-1 text-sm leading-6 text-muted">A ticker is shown only where the parent company trades publicly, cited to its own filing. Public examples open on the maker&apos;s site in a new tab.</p>
      <ToolDirectory/>
    </section>
  </AppShell>;
}
