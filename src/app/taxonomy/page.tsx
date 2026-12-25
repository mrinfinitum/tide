import type {Metadata} from "next";
import Link from "next/link";
import {AppShell} from "@/components/layout/app-shell";
import {PageHero} from "@/components/layout/page-hero";
import {TAXONOMY_VERSIONS} from "@/lib/frontier/taxonomy";

export const metadata:Metadata={title:"Taxonomy",description:"Versioned Frontier Drift definitions. Codes are never deleted; retired codes point to their replacements.",alternates:{canonical:"/taxonomy"}};

export default function TaxonomyIndex(){
  return <AppShell active="records">
    <PageHero tone="teal" tag="Definitions · versioned" title={<>Taxonomy<span className="text-inverse-muted">, kept.</span></>}
      lede={<p>Every record names the taxonomy version it was coded against. <span className="text-white">Codes are never deleted:</span> a retired code keeps its page and points to what replaced it.</p>}
      stats={[{value:TAXONOMY_VERSIONS.length,label:TAXONOMY_VERSIONS.length===1?"Version":"Versions"},{value:TAXONOMY_VERSIONS.find((version)=>version.status==="current")?.entries.length??0,label:"Current codes"},{value:TAXONOMY_VERSIONS.find((version)=>version.status==="current")?.version??"—",label:"Current version"}]}/>
    <div className="grid gap-2 pt-6 md:grid-cols-2">
      {TAXONOMY_VERSIONS.map((version)=><Link key={version.version} href={`/taxonomy/${version.version}`} className="card flex gap-4 p-6 hover:shadow-[inset_0_0_0_1px_var(--muted)]">
        <span aria-hidden className={`marker ${version.status==="current"?"marker-verified":""}`}/>
        <span><span className="mono text-[13px]">{version.version}</span> <span className="tag ml-2">{version.status}</span>
          <span className="mt-3 block text-sm leading-6 text-muted">{version.summary}</span>
          <span className="mono mt-3 block text-[11px] text-muted">published {version.published} · {version.entries.length} codes</span></span>
      </Link>)}
    </div>
  </AppShell>;
}
