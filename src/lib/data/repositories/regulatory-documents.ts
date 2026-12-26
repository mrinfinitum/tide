import "server-only";
import {databaseDateString,databaseTimestampString,queryRows} from "@/lib/db/server";
import {documentHash,type Agency,type RegulatoryDocument} from "@/lib/data/providers/federal-register";

export interface StoredRegulatoryDocument extends RegulatoryDocument{source:string;retrievedAt:string;contentSha256:string}

/** Stores each document version once: an unchanged document is skipped, a changed one is a new row. */
export async function insertRegulatoryDocuments(source:string,documents:readonly RegulatoryDocument[],retrievedAt:string):Promise<number>{
  let written=0;
  for(const doc of documents){
    const rows=await queryRows<{id:string}>(`insert into public.regulatory_documents
      (source,document_number,title,document_type,action,agencies,publication_date,effective_on,comments_close_on,html_url,abstract,retrieved_at,content_sha256)
      values ($1,$2,$3,$4,$5,$6::jsonb,$7::date,$8::date,$9::date,$10,$11,$12,$13)
      on conflict (source,document_number,content_sha256) do nothing returning id`,
      [source,doc.documentNumber,doc.title,doc.type,doc.action,JSON.stringify(doc.agencies),doc.publicationDate,doc.effectiveOn,doc.commentsCloseOn,doc.htmlUrl,doc.abstract,retrievedAt,documentHash(doc)]);
    written+=rows.length;
  }
  return written;
}

type Row={source:string;document_number:string;title:string;document_type:string;action:string|null;agencies:unknown;publication_date:string|Date;effective_on:string|Date|null;comments_close_on:string|Date|null;html_url:string;abstract:string|null;retrieved_at:string|Date;content_sha256:string};

/** The newest stored version of each document from a source, newest publication first. */
export async function listRegulatoryDocuments(source:string,limit=50):Promise<StoredRegulatoryDocument[]>{
  const rows=await queryRows<Row>(`select * from (
      select distinct on (document_number) source,document_number,title,document_type,action,agencies,publication_date,effective_on,comments_close_on,html_url,abstract,retrieved_at,content_sha256
      from public.regulatory_documents where source=$1 order by document_number,retrieved_at desc
    ) latest order by publication_date desc,document_number desc limit $2`,[source,limit]);
  const agencies=(value:unknown):Agency[]=>Array.isArray(value)?value.flatMap((a)=>a&&typeof a==="object"&&typeof (a as Agency).name==="string"?[{name:(a as Agency).name,id:(a as Agency).id??null,parentId:(a as Agency).parentId??null}]:[]):[];
  return rows.map((row)=>({source:row.source,documentNumber:row.document_number,title:row.title,type:row.document_type,action:row.action,agencies:agencies(row.agencies),
    publicationDate:databaseDateString(row.publication_date),effectiveOn:row.effective_on?databaseDateString(row.effective_on):null,commentsCloseOn:row.comments_close_on?databaseDateString(row.comments_close_on):null,
    htmlUrl:row.html_url,abstract:row.abstract,retrievedAt:databaseTimestampString(row.retrieved_at),contentSha256:row.content_sha256}));
}
