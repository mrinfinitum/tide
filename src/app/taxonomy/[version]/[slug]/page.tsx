import type {Metadata} from "next";
import Link from "next/link";
import {notFound} from "next/navigation";
import {RecordRow} from "@/components/frontier/record-row";
import {AppShell} from "@/components/layout/app-shell";
import {latestRecords} from "@/lib/frontier/records";
import {eraSlug,resolvePointer,taxonomyEntry,taxonomyVersion} from "@/lib/frontier/taxonomy";
import {pageMetadata} from "@/lib/frontier/seo";
import {JsonLd} from "@/components/frontier/json-ld";
import {termGraph} from "@/lib/frontier/structured-data";

type Params={params:Promise<{version:string;slug:string}>};

export async function generateMetadata({params}:Params):Promise<Metadata>{
  const {version,slug}=await params;
  const entry=taxonomyEntry(version,slug);
  return entry?pageMetadata({title:`${entry.label} (${version})`,description:entry.definition.length>=70?entry.definition:`${entry.label}: ${entry.definition} A Frontier Drift taxonomy term, version ${version}.`,path:`/taxonomy/${version}/${slug}`}):{title:"Definition not found"};
}

export default async function TaxonomyEntryPage({params}:Params){
  const {version:versionId,slug}=await params;
  const version=taxonomyVersion(versionId);
  const entry=taxonomyEntry(versionId,slug);
  if(!version||!entry)notFound();
  const replacements=entry.supersededBy.map(resolvePointer).filter((item)=>item!==undefined);
  const using=latestRecords().filter(({record})=>record.taxonomy.version===versionId&&(
    record.taxonomy.modes.includes(slug)||record.taxonomy.domains.includes(slug)||record.taxonomy.severity_tier===slug||eraSlug(record.taxonomy.era_tag)===slug||record.system.class===slug));
  return <AppShell active="records">
    <JsonLd data={termGraph(versionId,entry)}/>
    <header className="card px-6 md:px-12 pt-10 pb-10 md:pt-16">
      <nav aria-label="Breadcrumb" className="mono text-[12px] text-muted"><Link href="/taxonomy" className="hover:text-ink">Taxonomy</Link> / <Link href={`/taxonomy/${versionId}`} className="hover:text-ink">{versionId}</Link> / {slug}</nav>
      <p className="eyebrow mt-6">{entry.kind}{version.status==="legacy"?" · legacy code":""}</p>
      <h1 className="display mt-3 text-[clamp(2.2rem,4.5vw,3.8rem)]">{entry.label}</h1>
      <p className="mt-5 max-w-2xl text-lg leading-8 text-muted">{entry.definition}</p>
      {entry.note&&<p className="mt-3 max-w-2xl text-sm text-muted">{entry.note}</p>}
      <dl className="mono mt-6 grid max-w-2xl gap-1 text-[12px] text-muted"><div>code <span className="text-ink">{versionId}/{slug}</span></div><div>stable URL /taxonomy/{versionId}/{slug}</div></dl>
    </header>
    {replacements.length>0&&<section className="card mt-6 p-6" aria-labelledby="sup">
      <h2 id="sup" className="section-title !text-scenario">Superseded by</h2>
      <ul className="mt-3 space-y-2">{replacements.map(({version:v,entry:next})=><li key={`${v}/${next.slug}`}><Link href={`/taxonomy/${v}/${next.slug}`} className="text-link">{next.label}</Link> <span className="mono text-[12px] text-muted">{v}/{next.slug}</span></li>)}</ul>
      <p className="mt-4 text-sm text-muted">This code still resolves so older data and links keep working.</p>
    </section>}
    <section className="pt-10" aria-labelledby="used">
      <h2 id="used" className="section-title mb-3">Records coded with {versionId}/{slug} · {using.length}</h2>
      {using.length?<div className="grid gap-2">{using.map((item)=><RecordRow key={item.record.id} record={item.record}/>)}</div>:<p className="text-sm text-muted">No current records use this code.</p>}
    </section>
  </AppShell>;
}
