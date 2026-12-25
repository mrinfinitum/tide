import type {Metadata} from "next";
import Link from "next/link";
import {AppShell} from "@/components/layout/app-shell";
import {releases} from "@/lib/frontier/records";

export const metadata:Metadata={title:"Releases",description:"Frozen quarterly snapshots of the Frontier Drift index with JSON Lines bundles and SHA-256 manifests.",alternates:{canonical:"/releases"}};

const ENDPOINTS=[
  ["/api/v1/releases/latest.json","Pointer to the newest frozen release and its manifest digest. Cached for 5 minutes."],
  ["/api/v1/releases/{quarter}.json","A frozen release manifest. Immutable: cached for a year."],
  ["/api/v1/records/{id}.json","Newest version of one record, with digests."],
  ["/api/v1/records/{id}.v{n}.json","One exact record version. Immutable."],
  ["/data/records/{id}.v{n}.json","The raw record file the digests are computed over."],
  ["/.well-known/did.json","did:web document for the site, for agents and resolvers."],
  ["/llms.txt","Plain-text guide to the site for language models. A proposed convention, not a standard."],
] as const;

export default function ReleasesPage(){
  const list=releases();
  return <AppShell active="records">
    <header className="card px-6 md:px-12 pt-10 pb-10 md:pt-16">
      <p className="eyebrow">Snapshots</p>
      <h1 className="display mt-4 text-[clamp(2.4rem,5vw,4.2rem)]">Releases</h1>
      <p className="mt-5 max-w-2xl text-lg leading-8 text-muted">Each quarter the index is <span className="text-ink">frozen</span>: a JSON Lines bundle, a SHA-256 manifest and release notes. Frozen files never change; the build fails if one does.</p>
    </header>
    <section className="pt-8" aria-labelledby="list">
      <h2 id="list" className="section-title mb-3">Frozen releases · {list.length}</h2>
      {list.length?<div className="grid gap-2">{list.map((release,index)=><Link key={release.quarter} href={`/releases/${release.quarter}`} className="card flex flex-wrap items-center gap-x-6 gap-y-2 p-5 hover:shadow-[inset_0_0_0_1px_var(--muted)]">
        <span className="mono text-lg">{release.quarter}</span>{index===0&&<span className="tag">latest</span>}
        <span className="text-sm text-muted">{release.record_count} records · frozen {release.frozen_at.slice(0,10)} · methodology {release.methodology_release}</span>
      </Link>)}</div>:<p className="text-sm text-muted">No release has been frozen yet.</p>}
    </section>
    <section id="machine-readable" className="pt-12" aria-labelledby="mr">
      <h2 id="mr" className="section-title mb-3">Machine-readable endpoints</h2>
      <div className="card divide-y divide-[var(--line)]">{ENDPOINTS.map(([path,about])=><div key={path} className="grid gap-1 p-4 md:grid-cols-[22rem_1fr] md:gap-6">
        <code className="mono break-all text-[12px]">{path.includes("{")?path:<a className="text-link" href={path}>{path}</a>}</code><p className="text-sm text-muted">{about}</p>
      </div>)}</div>
    </section>
  </AppShell>;
}
