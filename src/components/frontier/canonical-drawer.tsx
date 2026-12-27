import {CopyButton} from "./copy-button";

export interface CanonicalRow{label:string;value:string|null;standard:string;maturity:"standard"|"community"|"draft"|"pending";href?:string}

const MATURITY:Record<CanonicalRow["maturity"],string>={
  standard:"Established standard",
  community:"Community specification",
  draft:"Forward-looking draft",
  pending:"Not yet assigned",
};

/** Every identifier a person, archive or agent can use to find and verify this exact record. */
export function CanonicalDrawer({rows}:{rows:readonly CanonicalRow[]}){
  return <details className="card group p-6 md:p-7">
    <summary className="flex cursor-pointer list-none items-center justify-between gap-4">
      <span><span className="block text-[16px] font-medium">Permanent identifiers</span><span className="meta mt-1 block">HTTP, content hash, IPFS, DID and DOI aliases for this version</span></span>
      <span aria-hidden className="mono text-muted transition-transform group-open:rotate-45">+</span>
    </summary>
    <dl className="mt-5 divide-y divide-[var(--line)] border-t hairline">
      {rows.map((row)=><div key={row.label} className="grid gap-2 py-3 md:grid-cols-[11rem_1fr_auto] md:items-center">
        <dt><span className="block text-sm">{row.label}</span><span className="meta block !text-[12px]">{MATURITY[row.maturity]} · {row.standard}</span></dt>
        <dd className="mono min-w-0 break-all text-[12px] leading-5 text-muted">{row.value?row.href?<a href={row.href} {...(/^https?:/.test(row.href)?{target:"_blank",rel:"noreferrer"}:{})} className="text-link hover:text-ink">{row.value}</a>:row.value:"—"}</dd>
        {row.value?<CopyButton value={row.value} label={row.label}/>:<span/>}
      </div>)}
    </dl>
  </details>;
}
