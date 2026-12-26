import type {Metadata} from "next";
import Link from "next/link";
import {notFound} from "next/navigation";
import {AppShell} from "@/components/layout/app-shell";
import {taxonomyVersion,type TaxonomyKind} from "@/lib/frontier/taxonomy";
import {pageMetadata} from "@/lib/frontier/seo";
import {JsonLd} from "@/components/frontier/json-ld";
import {taxonomyGraph} from "@/lib/frontier/structured-data";

type Params={params:Promise<{version:string}>};
const KIND_TITLES:Record<TaxonomyKind,string>={mode:"Failure modes",domain:"Domains",tier:"Severity tiers",era:"Eras",class:"System classes"};

export async function generateMetadata({params}:Params):Promise<Metadata>{
  const version=taxonomyVersion((await params).version);
  return version?pageMetadata({title:`Taxonomy ${version.version}`,description:version.summary,path:`/taxonomy/${version.version}`}):{title:"Taxonomy version not found"};
}

export default async function TaxonomyVersionPage({params}:Params){
  const version=taxonomyVersion((await params).version);
  if(!version)notFound();
  const kinds=(Object.keys(KIND_TITLES) as TaxonomyKind[]).filter((kind)=>version.entries.some((entry)=>entry.kind===kind));
  return <AppShell active="records">
    <JsonLd data={taxonomyGraph(version)}/>
    <header className="card px-6 md:px-12 pt-10 pb-10 md:pt-16">
      <nav aria-label="Breadcrumb" className="mono text-[12px] text-muted"><Link href="/taxonomy" className="hover:text-ink">Taxonomy</Link> / {version.version}</nav>
      <h1 className="display mt-4 text-[clamp(2.2rem,4.5vw,3.8rem)]">Taxonomy {version.version}</h1>
      <p className="mt-5 max-w-2xl text-lg leading-8 text-muted">{version.summary}</p>
      <p className="mono mt-4 text-[12px] text-muted">{version.status} · published {version.published}</p>
    </header>
    {kinds.map((kind)=><section key={kind} className="pt-10" aria-labelledby={`k-${kind}`}>
      <h2 id={`k-${kind}`} className="section-title mb-3">{KIND_TITLES[kind]}</h2>
      <div className="grid gap-2 md:grid-cols-2">{version.entries.filter((entry)=>entry.kind===kind).map((entry)=>
        <Link key={entry.slug} href={`/taxonomy/${version.version}/${entry.slug}`} className="card p-5 hover:shadow-[inset_0_0_0_1px_var(--muted)]">
          <span className="mono text-[12px] text-muted">{entry.slug}</span>
          <span className="mt-1 block font-medium">{entry.label}</span>
          <span className="mt-2 block text-sm leading-6 text-muted">{entry.definition}</span>
          {entry.supersededBy.length>0&&<span className="mono mt-3 block text-[11px] text-scenario">superseded by {entry.supersededBy.join(", ")}</span>}
        </Link>)}</div>
    </section>)}
  </AppShell>;
}
