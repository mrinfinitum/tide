import Link from "next/link";
import type {FrontierRecord} from "@/lib/schema";
import {StatusBadge} from "./status-badge";
import {HarmStrip,TierPips} from "./harm-strip";
import {readableDate,taxonomyLabel} from "@/lib/frontier/presentation";

/** A record card. featured: the large lead card on /records, with a longer summary and labelled harm squares. */
export function RecordRow({record,featured=false}:{record:FrontierRecord;featured?:boolean}){
  const scenario=record.status==="scenario-2045";
  return <article className={`card flex h-full gap-4 ${featured?"p-6 md:p-9":"p-5 md:p-6"}`}>
    <span aria-hidden className={`marker ${scenario?"marker-scenario":"marker-verified"}`}/>
    <div className="flex min-w-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        {featured&&<span className="eyebrow text-ink">Latest record</span>}
        <span className="mono text-[12px] text-muted">{record.id}</span>
        <StatusBadge status={record.status}/>
        <span className="meta inline-flex items-center gap-1.5"><TierPips tier={record.taxonomy.severity_tier}/>{taxonomyLabel(record.taxonomy.version,record.taxonomy.severity_tier)}</span>
      </div>
      <h3 className={featured?"mt-4 max-w-4xl text-[clamp(1.6rem,3vw,2.3rem)] leading-[1.12] tracking-[-.025em]":"mt-3 text-lg font-medium leading-snug tracking-[-.015em] md:text-xl"}><Link href={`/records/${record.id}`} className="hover:underline">{record.title}</Link></h3>
      <p className={featured?"mt-4 line-clamp-4 max-w-3xl text-[17px] leading-8 text-muted":"mt-2 line-clamp-2 max-w-3xl text-sm leading-6 text-muted"}>{record.summary}</p>
      <div className="mt-auto flex flex-wrap items-end justify-between gap-x-6 gap-y-3 pt-4">
        <p className="meta min-w-0 flex-1">{scenario?"Horizon":"Occurred"} {readableDate(record.occurred_at)} · {record.system.identifier} · {record.taxonomy.domains.map((domain)=>taxonomyLabel(record.taxonomy.version,domain)).join(", ")}{featured&&` · ${record.evidence.length} ${record.evidence.length===1?"source":"sources"}`}</p>
        <HarmStrip harms={record.harms} labels={featured}/>
      </div>
    </div>
  </article>;
}
