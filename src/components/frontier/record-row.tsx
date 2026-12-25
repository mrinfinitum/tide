import Link from "next/link";
import type {FrontierRecord} from "@/lib/schema";
import {StatusBadge} from "./status-badge";
import {readableDate,taxonomyLabel} from "@/lib/frontier/presentation";

export function RecordRow({record}:{record:FrontierRecord}){
  const scenario=record.status==="scenario-2045";
  return <article className="card flex gap-4 p-5 md:p-6">
    <span aria-hidden className={`marker ${scenario?"marker-scenario":"marker-verified"}`}/>
    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="mono text-[12px] text-muted">{record.id}</span>
        <StatusBadge status={record.status}/>
        <span className="meta">{taxonomyLabel(record.taxonomy.version,record.taxonomy.severity_tier)}</span>
      </div>
      <h3 className="mt-3 text-lg font-medium leading-snug tracking-[-.015em] md:text-xl"><Link href={`/records/${record.id}`} className="hover:underline">{record.title}</Link></h3>
      <p className="mt-2 line-clamp-2 max-w-3xl text-sm leading-6 text-muted">{record.summary}</p>
      <p className="meta mt-3">{scenario?"Horizon":"Occurred"} {readableDate(record.occurred_at)} · {record.system.identifier} · {record.taxonomy.domains.map((domain)=>taxonomyLabel(record.taxonomy.version,domain)).join(", ")}</p>
    </div>
  </article>;
}
