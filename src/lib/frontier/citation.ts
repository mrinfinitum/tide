// Citation formats for Frontier Drift records. Pure functions: the same record and access date always
// produce the same citation.
import type {FrontierRecord} from "@/lib/schema";

export interface CitationContext{
  /** URL the reader actually used (version-pinned page). */
  url:string;
  /** ISO date the reader accessed the record. */
  accessed:string;
  publisher:string;
  /** Content-addressed identifier of the exact record bytes. */
  contentUri?:string;
}

const MONTHS=["January","February","March","April","May","June","July","August","September","October","November","December"];

function dateParts(iso:string):number[]{
  return iso.slice(0,10).split("-").map(Number);
}

/** "December 24, 2026", as APA retrieval statements write dates. */
function apaDate(iso:string):string{
  const [y,m,d]=dateParts(iso);
  return `${MONTHS[(m??1)-1]} ${d??1}, ${y}`;
}

/** APA 7, dataset-style reference. */
export function apa(record:FrontierRecord,ctx:CitationContext):string{
  const year=dateParts(record.revisions.recorded_at)[0];
  const version=`Version ${record.revisions.version}`;
  const kind=record.status==="scenario-2045"?"Scenario record":"Data set record";
  return `${ctx.publisher}. (${year}). ${record.title} (${record.id}, ${version}) [${kind}]. ${ctx.publisher}. Retrieved ${apaDate(ctx.accessed)}, from ${ctx.url}`;
}

function bibEscape(text:string):string{
  return text.replace(/[\\{}]/g,(char)=>`\\${char}`).replace(/&/g,"\\&").replace(/%/g,"\\%").replace(/\$/g,"\\$").replace(/#/g,"\\#").replace(/_/g,"\\_");
}

export function bibtex(record:FrontierRecord,ctx:CitationContext):string{
  const key=`frontierdrift_${record.id.toLowerCase().replace(/-/g,"_")}_v${record.revisions.version}`;
  const year=dateParts(record.revisions.recorded_at)[0];
  const fields:Array<[string,string]>=[
    ["title",`{${bibEscape(record.title)}}`],
    ["author",`{${bibEscape(ctx.publisher)}}`],
    ["organization",`{${bibEscape(ctx.publisher)}}`],
    ["year",`{${year}}`],
    ["version",`{${record.revisions.version}}`],
    ["number",`{${record.id}}`],
    ["url",`{${ctx.url}}`],
    ["urldate",`{${ctx.accessed.slice(0,10)}}`],
    ["note",`{${record.status==="scenario-2045"?"2045 scenario, not an observed event. ":""}Methodology ${record.methodology_release}${ctx.contentUri?`; content ${ctx.contentUri}`:""}}`],
  ];
  if(record.canonicals.doi)fields.push(["doi",`{${record.canonicals.doi}}`]);
  return `@misc{${key},\n${fields.map(([name,value])=>`  ${name} = ${value}`).join(",\n")}\n}`;
}

/** CSL-JSON item, accepted by Zotero, Pandoc and most reference managers. */
export function cslJson(record:FrontierRecord,ctx:CitationContext):Record<string,unknown>{
  const [y,m,d]=dateParts(ctx.accessed);
  const issued=dateParts(record.revisions.recorded_at);
  return {
    id:`${record.id}/v${record.revisions.version}`,
    type:"dataset",
    title:record.title,
    author:[{literal:ctx.publisher}],
    publisher:ctx.publisher,
    issued:{"date-parts":[[issued[0],issued[1],issued[2]]]},
    accessed:{"date-parts":[[y,m,d]]},
    version:String(record.revisions.version),
    number:record.id,
    URL:ctx.url,
    ...(record.canonicals.doi?{DOI:record.canonicals.doi}:{}),
    note:[record.status==="scenario-2045"?"2045 scenario, not an observed event.":null,`Methodology ${record.methodology_release}.`,ctx.contentUri?`Content ${ctx.contentUri}.`:null].filter(Boolean).join(" "),
  };
}
