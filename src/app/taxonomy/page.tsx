import type {Metadata} from "next";
import Link from "next/link";
import {AppShell} from "@/components/layout/app-shell";
import {PageHero} from "@/components/layout/page-hero";
import {TAXONOMY_VERSIONS} from "@/lib/frontier/taxonomy";
import {pageMetadata} from "@/lib/frontier/seo";
import {JsonLd} from "@/components/frontier/json-ld";
import {sectionGraph} from "@/lib/frontier/structured-data";

export const metadata:Metadata=pageMetadata({title:"Taxonomy",description:"Versioned Frontier Drift definitions. Codes are never deleted; retired codes point to their replacements.",path:"/taxonomy"});

export default function TaxonomyIndex(){
  return <AppShell active="records">
    <JsonLd data={sectionGraph("/taxonomy","CollectionPage")}/>
    <PageHero tone="teal" eyebrow={`Definitions · ${TAXONOMY_VERSIONS.length} versions`} title="Taxonomy"
      lede={<p>Every record names the taxonomy version it was coded against. Codes are never deleted: a retired code keeps its page and points to what replaced it.</p>}/>
    <div className="grid gap-2 pt-6 md:grid-cols-2">
      {TAXONOMY_VERSIONS.map((version)=><Link key={version.version} href={`/taxonomy/${version.version}`} className="card flex gap-4 p-6">
        <span aria-hidden className={`marker ${version.status==="current"?"marker-verified":""}`}/>
        <span><span className="mono text-[13px]">{version.version}</span> <span className="tag ml-2">{version.status}</span>
          <span className="mt-3 block text-sm leading-6 text-muted">{version.summary}</span>
          <span className="mono mt-3 block text-[11px] text-muted">published {version.published} · {version.entries.length} codes</span></span>
      </Link>)}
    </div>
  </AppShell>;
}
