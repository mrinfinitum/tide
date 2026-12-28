import "server-only";
import {databaseTimestampString,queryRows} from "@/lib/db/server";
import {shownExcerpt,type ColumnWrite} from "@/lib/columns/writers";

export const COLUMNS_PROVIDER="columns";

export interface StoredColumn {id:string;writer:string;url:string;title:string;excerpt:string;publishedAt:string;retrievedAt:string}

type Timestamp=string|Date;
const FIELDS=["writer","url","title","excerpt","published_at","retrieved_at"] as const;

/** Append-only: a column already stored keeps every field as first observed, including a hidden status. */
export async function insertColumns(items:readonly ColumnWrite[]):Promise<number>{
  let written=0;
  for(let start=0;start<items.length;start+=50){
    const chunk=items.slice(start,start+50);
    const values:unknown[]=[];
    const tuples=chunk.map((item)=>{
      const offset=values.length;
      values.push(item.writer,item.url,item.title,item.excerpt,item.publishedAt,item.retrievedAt);
      return `(${FIELDS.map((_,index)=>`$${offset+index+1}`).join(",")})`;
    });
    const rows=await queryRows<{id:string}>(`insert into public.column_items (${FIELDS.join(",")})
      values ${tuples.join(",")}
      on conflict (writer,url) do nothing
      returning id`,values);
    written+=rows.length;
  }
  return written;
}

interface Row {id:string|number;writer:string;url:string;title:string;excerpt:string;published_at:Timestamp;retrieved_at:Timestamp}

/** Published columns, newest first, as known at `asOfIso` (nothing retrieved later is shown). */
export async function listColumns(input:{asOfIso:string;limit:number;writers?:readonly string[]}):Promise<StoredColumn[]>{
  const rows=await queryRows<Row>(`select id,writer,url,title,excerpt,published_at,retrieved_at
    from public.column_items
    where status='published' and retrieved_at <= $1 and ($2::text[] is null or writer = any($2::text[]))
    order by published_at desc, id desc
    limit $3`,[input.asOfIso,input.writers?[...input.writers]:null,input.limit]);
  return rows.map((row)=>({id:String(row.id),writer:row.writer,url:row.url,title:row.title,excerpt:shownExcerpt(row.writer,row.excerpt),publishedAt:databaseTimestampString(row.published_at),retrievedAt:databaseTimestampString(row.retrieved_at)}));
}

/** Starts a logged refresh run unless one began within the last `minIntervalMinutes`; null when too soon. */
export async function claimColumnsRefresh(input:{startedAt:string;minIntervalMinutes:number;requested:number;metadata:Record<string,unknown>}):Promise<string|null>{
  const rows=await queryRows<{id:string}>(`insert into public.ingestion_runs
    (provider,started_at,completed_at,status,requested_series,successful_series,failed_series,observations_written,errors,metadata)
    select $1,$2,null,'running',$3,0,0,0,'[]'::jsonb,$4::jsonb
    where not exists (select 1 from public.ingestion_runs where provider=$1 and started_at > $2::timestamptz - make_interval(mins => $5))
    returning id`,[COLUMNS_PROVIDER,input.startedAt,input.requested,JSON.stringify(input.metadata),input.minIntervalMinutes]);
  return rows[0]?.id??null;
}
