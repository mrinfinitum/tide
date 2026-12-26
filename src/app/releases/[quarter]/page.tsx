import type {Metadata} from "next";
import Link from "next/link";
import {notFound} from "next/navigation";
import {ReleaseFiles} from "@/components/frontier/release-files";
import {AppShell} from "@/components/layout/app-shell";
import {getRecord,getRelease} from "@/lib/frontier/records";
import {pageMetadata} from "@/lib/frontier/seo";
import {JsonLd} from "@/components/frontier/json-ld";
import {releaseGraph} from "@/lib/frontier/structured-data";

type Params={params:Promise<{quarter:string}>};

export async function generateMetadata({params}:Params):Promise<Metadata>{
  const release=getRelease((await params).quarter);
  return release?pageMetadata({title:`Release ${release.quarter}`,description:`Frozen ${release.quarter} snapshot of ${release.record_count} Frontier Drift records, with a JSON Lines bundle and a SHA-256 manifest. ${release.notes}`,path:`/releases/${release.quarter}`,types:{"application/json":`/api/v1/releases/${release.quarter}.json`}}):{title:"Release not found"};
}

export default async function ReleasePage({params}:Params){
  const release=getRelease((await params).quarter);
  if(!release)notFound();
  return <AppShell active="records">
    <JsonLd data={releaseGraph(release)}/>
    <header className="card px-6 md:px-12 pt-10 pb-10 md:pt-16">
      <nav aria-label="Breadcrumb" className="mono text-[12px] text-muted"><Link href="/releases" className="hover:text-ink">Releases</Link> / {release.quarter}</nav>
      <p className="eyebrow mt-6">Frozen {release.frozen_at.replace("T"," ").replace("Z"," UTC")}</p>
      <h1 className="display mt-3 text-[clamp(2.4rem,5vw,4.2rem)]">Release {release.quarter}</h1>
      <p className="mt-5 max-w-2xl text-lg leading-8 text-muted">{release.notes}</p>
      <p className="mono mt-4 text-[12px] text-muted">{release.record_count} records · schema {release.schema_version} · methodology {release.methodology_release}</p>
    </header>
    <section className="pt-8" aria-labelledby="files"><h2 id="files" className="section-title mb-3">Files</h2><ReleaseFiles release={release}/></section>
    <section className="pt-10" aria-labelledby="verify">
      <h2 id="verify" className="section-title mb-3">Verify a download</h2>
      <div className="card p-5 text-sm leading-6 text-muted">
        <p>Download the files keeping their <code className="mono text-ink">data/…</code> paths, then from the folder that contains <code className="mono text-ink">data/</code> run:</p>
        <pre className="mono mt-3 overflow-x-auto rounded-lg bg-canvas p-4 text-[12px] text-ink shadow-[inset_0_0_0_1px_var(--line)]">shasum -a 256 -c data/releases/{release.quarter}/manifest.sha256</pre>
        <p className="mt-3">Every line should end in OK. The manifest itself is listed with its digest in <a className="text-link text-ink" href="/api/v1/releases/latest.json">latest.json</a>.</p>
      </div>
    </section>
    <section className="pt-10" aria-labelledby="recs">
      <h2 id="recs" className="section-title mb-3">Records in this release</h2>
      <div className="card divide-y divide-[var(--line)]">{release.records.map((entry)=>{
        const title=getRecord(entry.id,entry.version)?.record.title;
        return <div key={entry.id} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 p-4">
          <Link href={`/records/${entry.id}/v${entry.version}`} className="mono text-[13px] text-link">{entry.id} v{entry.version}</Link>
          <span className={`mono text-[11px] ${entry.status==="scenario-2045"?"text-scenario":"text-verified"}`}>{entry.status==="scenario-2045"?"2045 scenario":"verified"}</span>
          <span className="min-w-0 flex-1 text-sm text-muted">{title}</span>
        </div>;
      })}</div>
    </section>
  </AppShell>;
}
