// Builds everything a record page shows that is derived rather than stored: canonical aliases,
// citations and JSON-LD. Kept out of components so it is testable and reproducible.
import type {Dataset,WithContext} from "schema-dts";
import type {CompiledRecord} from "@/lib/schema";
import {apa,bibtex,cslJson} from "./citation";
import {SITE_NAME,absoluteUrl} from "./site";
import {taxonomyEntry} from "./taxonomy";

const MONTHS=["January","February","March","April","May","June","July","August","September","October","November","December"];

/** "2045" → "2045", "2026-12" → "December 2026", "2026-12-23" → "23 December 2026". Anything else is returned as given. */
export function readableDate(iso:string):string{
  const m=/^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/.exec(iso);
  if(!m)return iso;
  const [,year,month,day]=m;
  if(!month)return year;
  const name=MONTHS[Number(month)-1];
  if(!name)return iso;
  return day?`${Number(day)} ${name} ${year}`:`${name} ${year}`;
}

/** "2026-12-24T04:40:38Z" → "24 December 2026, 04:40 UTC". */
export function readableTimestamp(iso:string):string{
  const m=/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(iso);
  return m?`${readableDate(m[1])}, ${m[2]} UTC`:iso;
}

/** The human label for a taxonomy code ("T2-cascade" → "T2 · Cascade"), or the code itself if unknown. */
export function taxonomyLabel(version:string,slug:string):string{
  return taxonomyEntry(version,slug)?.label??slug;
}

export function versionPath(id:string,version:number){ return `/records/${id}/v${version}`; }

export function canonicalRows(item:CompiledRecord){
  const {record,digests}=item;
  return [
    {label:"Permanent HTTP identifier",value:record.canonicals.primary_http,standard:"HTTP URI on frontierdrift.org",maturity:"standard" as const},
    {label:"This version, served now",value:absoluteUrl(versionPath(record.id,record.revisions.version)),standard:"HTTP, version-pinned",maturity:"standard" as const,href:versionPath(record.id,record.revisions.version)},
    {label:"Record JSON",value:absoluteUrl(`/${digests.path}`),standard:"Exact bytes the digests cover",maturity:"standard" as const,href:`/${digests.path}`},
    {label:"SHA-256",value:digests.sha256,standard:"FIPS 180-4",maturity:"standard" as const},
    {label:"Named information",value:digests.ni_uri,standard:"IETF RFC 6920",maturity:"standard" as const},
    {label:"IPFS CID",value:`ipfs://${digests.cid}`,standard:"Multiformats CIDv1, raw, sha2-256; computed, not pinned",maturity:"community" as const},
    {label:"DID alias",value:record.canonicals.did_uri,standard:"W3C DID Core; did:web method is a W3C CCG draft",maturity:"draft" as const},
    {label:"DOI",value:record.canonicals.doi,standard:"ISO 26324",maturity:record.canonicals.doi?"standard" as const:"pending" as const},
  ];
}

export function citationFormats(item:CompiledRecord,accessed:string){
  const ctx={url:absoluteUrl(versionPath(item.record.id,item.record.revisions.version)),accessed,publisher:SITE_NAME,contentUri:item.digests.ni_uri};
  return [
    {key:"apa",label:"APA",text:apa(item.record,ctx)},
    {key:"bibtex",label:"BibTeX",text:bibtex(item.record,ctx)},
    {key:"csl",label:"CSL-JSON",text:JSON.stringify(cslJson(item.record,ctx),null,2)},
  ];
}

/** The record's Dataset node id. It carries a #dataset fragment so it never shares an @id with the record's web page
 * (the page URL itself): Google merges nodes with one @id, and the merged Dataset then inherited the page's
 * isPartOf → WebSite, which Search Console flags as an invalid object type for a Dataset. */
export function recordDatasetId(record:CompiledRecord["record"]):string{
  return `${record.canonicals.primary_http}#dataset`;
}

export function recordJsonLd(item:CompiledRecord):WithContext<Dataset>{
  const {record,digests}=item;
  const scenario=record.status==="scenario-2045";
  return {
    "@context":"https://schema.org",
    "@type":"Dataset",
    "@id":recordDatasetId(record),
    name:record.title,
    description:`${scenario?"2045 scenario, not an observed event. ":""}${record.summary}`,
    identifier:[record.id,digests.ni_uri,`ipfs://${digests.cid}`,...(record.canonicals.did_uri?[record.canonicals.did_uri]:[]),...(record.canonicals.doi?[`https://doi.org/${record.canonicals.doi}`]:[])],
    url:absoluteUrl(`/records/${record.id}`),
    sameAs:record.canonicals.primary_http,
    version:String(record.revisions.version),
    dateCreated:record.revisions.recorded_at,
    temporalCoverage:record.occurred_at,
    isAccessibleForFree:true,
    creativeWorkStatus:scenario?"Scenario":record.status,
    keywords:[record.taxonomy.severity_tier,record.taxonomy.era_tag,...record.taxonomy.modes,...record.taxonomy.domains],
    creator:{"@type":"Organization",name:SITE_NAME,url:absoluteUrl("/")},
    isBasedOn:record.evidence.map((source)=>source.uri),
    distribution:{"@type":"DataDownload",encodingFormat:"application/json",contentUrl:absoluteUrl(`/${digests.path}`),contentSize:`${digests.bytes} B`,sha256:digests.sha256},
    measurementTechnique:`Frontier Drift methodology ${record.methodology_release}`,
  };
}
