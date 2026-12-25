import "server-only";
import {databaseTimestampString,queryRows} from "@/lib/db/server";
import type {FeedItemWrite,FeedSource,FeedTopic} from "@/lib/future-feed/sources";

export const FEED_PROVIDER="future-feed";

export interface StoredFeedItem {
  id:string;
  source:FeedSource;
  url:string;
  title:string;
  text:string|null;
  author:string|null;
  authorUrl:string|null;
  license:string|null;
  imageUrl:string|null;
  imageAlt:string|null;
  imageWidth:number|null;
  imageHeight:number|null;
  topic:FeedTopic;
  tag:string;
  publishedAt:string;
  retrievedAt:string;
}

type Timestamp=string|Date;
const COLUMNS=["source","source_id","url","title","body","author","author_url","license","image_url","image_alt","image_width","image_height","topic","tag","published_at","retrieved_at"] as const;

/** Append-only: an item already stored keeps every field as first observed, including a hidden status. */
export async function insertFeedItems(items:readonly FeedItemWrite[]):Promise<number>{
  let written=0;
  for(let start=0;start<items.length;start+=50){
    const chunk=items.slice(start,start+50);
    const values:unknown[]=[];
    const tuples=chunk.map((item)=>{
      const offset=values.length;
      values.push(item.source,item.sourceId,item.url,item.title,item.text,item.author,item.authorUrl,item.license,item.imageUrl,item.imageAlt,item.imageWidth,item.imageHeight,item.topic,item.tag,item.publishedAt,item.retrievedAt);
      return `(${COLUMNS.map((_,index)=>`$${offset+index+1}`).join(",")})`;
    });
    const rows=await queryRows<{id:string}>(`insert into public.future_feed_items (${COLUMNS.join(",")})
      values ${tuples.join(",")}
      on conflict (source,source_id) do nothing
      returning id`,values);
    written+=rows.length;
  }
  return written;
}

interface Row {id:string|number;source:FeedSource;url:string;title:string;body:string|null;author:string|null;author_url:string|null;license:string|null;image_url:string|null;image_alt:string|null;image_width:number|null;image_height:number|null;topic:FeedTopic;tag:string;published_at:Timestamp;retrieved_at:Timestamp}

const mapRow=(row:Row):StoredFeedItem=>({
  id:String(row.id),source:row.source,url:row.url,title:row.title,text:row.body,author:row.author,authorUrl:row.author_url,license:row.license,
  imageUrl:row.image_url,imageAlt:row.image_alt,imageWidth:row.image_width,imageHeight:row.image_height,topic:row.topic,tag:row.tag,
  publishedAt:databaseTimestampString(row.published_at),retrievedAt:databaseTimestampString(row.retrieved_at),
});

/** Published items, newest first, as known at `asOfIso` (nothing retrieved later is shown). */
export async function listFeedItems(input:{asOfIso:string;limit:number;source?:FeedSource;topic?:FeedTopic}):Promise<StoredFeedItem[]>{
  const rows=await queryRows<Row>(`select id,source,url,title,body,author,author_url,license,image_url,image_alt,image_width,image_height,topic,tag,published_at,retrieved_at
    from public.future_feed_items
    where status='published' and retrieved_at <= $1 and ($2::text is null or source=$2) and ($3::text is null or topic=$3)
    order by published_at desc, id desc
    limit $4`,[input.asOfIso,input.source??null,input.topic??null,input.limit]);
  return rows.map(mapRow);
}

/** Item counts by source, for the filter row. */
export async function countFeedItems():Promise<Record<string,number>>{
  const rows=await queryRows<{source:string;count:string|number}>(`select source,count(*) as count from public.future_feed_items where status='published' group by source`);
  return Object.fromEntries(rows.map((row)=>[row.source,Number(row.count)]));
}

/**
 * Starts a logged refresh run unless one began within the last `minIntervalMinutes`. Returns the run's id, or
 * null when it is too soon. The check and the insert are one statement, so concurrent page views rarely
 * start two runs, and a duplicate run is harmless because writes are append-only.
 */
export async function claimFeedRefresh(input:{startedAt:string;minIntervalMinutes:number;requested:number;metadata:Record<string,unknown>}):Promise<string|null>{
  const rows=await queryRows<{id:string}>(`insert into public.ingestion_runs
    (provider,started_at,completed_at,status,requested_series,successful_series,failed_series,observations_written,errors,metadata)
    select $1,$2,null,'running',$3,0,0,0,'[]'::jsonb,$4::jsonb
    where not exists (select 1 from public.ingestion_runs where provider=$1 and started_at > $2::timestamptz - make_interval(mins => $5))
    returning id`,[FEED_PROVIDER,input.startedAt,input.requested,JSON.stringify(input.metadata),input.minIntervalMinutes]);
  return rows[0]?.id??null;
}
