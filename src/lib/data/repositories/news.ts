import "server-only";
import {isSexualizedContent} from "@/lib/content/sexual-content";
import {databaseTimestampString,queryRows} from "@/lib/db/server";
import {AI_LAUNCH_SQL,isAiLaunchHeadline} from "@/lib/news/ai-launch";
import {uniqueByUrl} from "@/lib/news/unique";
import type {ClassifiedStory,IndexPack,ThreatIndexResult,ThreatSignal} from "@/lib/threat/engine";
import {isThreatCategory,type SourceKind,type ThreatStage} from "@/lib/threat/taxonomy";
import {UNSCORED_SOURCE_SLUGS} from "@/lib/threat/sources";

export interface NewsItemWrite {
  url:string;
  sourceSlug:string;
  sourceName:string;
  sourceKind:SourceKind;
  title:string;
  summary:string|null;
  publishedAt:string;
  availableAt:string;
  /** The image the publisher attached in its feed, if any. */
  imageUrl?:string|null;
}

export interface StoredNewsItem {
  id:string;
  url:string;
  sourceName:string;
  sourceKind:SourceKind;
  title:string;
  summary:string|null;
  publishedAt:string;
  availableAt:string;
  imageUrl:string|null;
}

type Timestamp=string|Date;

/** Append-only: an existing URL is never overwritten, preserving the first observation. */
export async function insertNewsItems(input:readonly NewsItemWrite[]):Promise<number>{
  const rows=uniqueByUrl(input);
  let written=0;
  for(let start=0;start<rows.length;start+=100){
    const chunk=rows.slice(start,start+100);
    const values:unknown[]=[];
    const tuples=chunk.map((row)=>{const offset=values.length;values.push(row.url,row.sourceSlug,row.sourceName,row.sourceKind,row.title,row.summary,row.publishedAt,row.availableAt,row.imageUrl??null);return `(${Array.from({length:9},(_,index)=>`$${offset+index+1}`).join(",")})`;});
    // A story already stored keeps every field as first observed; only a missing image may be filled in.
    const inserted=await queryRows<{inserted:boolean}>(`insert into public.news_items (url,source_slug,source_name,source_kind,title,summary,published_at,available_at,image_url)
      values ${tuples.join(",")}
      on conflict (url) do update set image_url=excluded.image_url
        where public.news_items.image_url is null and excluded.image_url is not null
      returning (xmax = 0) as inserted`,values);
    written+=inserted.filter((row)=>row.inserted).length;
  }
  return written;
}

/** Shorter feed summaries are treated as missing when choosing which article pages to read. */
const USABLE_SUMMARY_CHARS=60;

/** Recent stories with no picture or no usable summary whose article page has not been read yet, newest first.
 *  Aggregator links are left out: their pages are not the article. */
export async function listStoriesNeedingArticlePage(sinceIso:string,limit:number):Promise<{id:string;url:string}[]>{
  return queryRows<{id:string;url:string}>(`select id,url from public.news_items
    where published_at >= $1 and image_checked_at is null and url not like 'https://news.google.com/%'
      and (image_url is null or coalesce(length(btrim(summary)),0) < $3)
    order by published_at desc limit $2`,[sinceIso,limit,USABLE_SUMMARY_CHARS]);
}

/** Records that a story's article page was read at checkedAt, with the picture and description it offered, if any.
 *  A picture already stored is never replaced; the description is kept beside the feed's summary, never over it. */
export async function recordArticlePage(id:string,imageUrl:string|null,description:string|null,checkedAt:string):Promise<boolean>{
  const rows=await queryRows<{image_origin:string|null}>(`update public.news_items
    set image_checked_at=$3,
      page_description=$4,
      image_url=case when image_url is null then $2 else image_url end,
      image_origin=case when image_url is null and $2::text is not null then 'article' else image_origin end
    where id=$1 and image_checked_at is null
    returning image_origin`,[id,imageUrl,checkedAt,description]);
  return rows[0]?.image_origin==="article"&&imageUrl!==null;
}

function mapItem(row:{id:string;url:string;source_name:string;source_kind:SourceKind;title:string;summary:string|null;published_at:Timestamp;available_at:Timestamp;image_url?:string|null}):StoredNewsItem{
  return {id:row.id,url:row.url,sourceName:row.source_name,sourceKind:row.source_kind,title:row.title,summary:row.summary,publishedAt:databaseTimestampString(row.published_at),availableAt:databaseTimestampString(row.available_at),imageUrl:row.image_url??null};
}

export async function listUnclassifiedItems(promptVersion:number,sinceIso:string,limit:number):Promise<StoredNewsItem[]>{
  const rows=await queryRows<Parameters<typeof mapItem>[0]>(`select n.id,n.url,n.source_name,n.source_kind,n.title,n.summary,n.published_at,n.available_at
    from public.news_items n
    where n.published_at >= $2 and not (n.source_slug = any($4::text[]))
      and not exists (select 1 from public.news_classifications c where c.news_item_id=n.id and c.prompt_version=$1)
    order by n.published_at desc
    limit $3`,[promptVersion,sinceIso,limit,[...UNSCORED_SOURCE_SLUGS]]);
  return rows.map(mapItem);
}

export async function insertClassification(input:{newsItemId:string;status:"classified"|"refused";model:string;requestedModel:string;promptVersion:number;classifiedAt:string;relevant:boolean|null;stage:string|null;harmTarget:string|null;economicRelevance:string|null;domains:string[];signals:ThreatSignal[];entities:string[];neutralSummary:string|null;stopReason:string|null;usage:Record<string,unknown>}):Promise<void>{
  await queryRows(`insert into public.news_classifications
    (news_item_id,status,model,requested_model,prompt_version,classified_at,relevant,stage,harm_target,economic_relevance,domains,signals,entities,neutral_summary,stop_reason,usage)
    values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12::jsonb,$13::jsonb,$14,$15,$16::jsonb)
    on conflict (news_item_id,prompt_version) do nothing`,
  [input.newsItemId,input.status,input.model,input.requestedModel,input.promptVersion,input.classifiedAt,input.relevant,input.stage,input.harmTarget,input.economicRelevance,JSON.stringify(input.domains),JSON.stringify(input.signals),JSON.stringify(input.entities),input.neutralSummary,input.stopReason,JSON.stringify(input.usage)]);
}

function parseSignals(value:unknown):ThreatSignal[]{
  if(!Array.isArray(value))return[];
  return value.flatMap((item)=>{
    if(!item||typeof item!=="object")return[];
    const record=item as Record<string,unknown>;
    if(!isThreatCategory(record.category)||typeof record.severity!=="number")return[];
    return[{category:record.category,severity:record.severity,rationale:typeof record.rationale==="string"?record.rationale:""}];
  });
}

interface ClassifiedRow {
  news_item_id:string;classification_id:string;title:string;url:string;source_name:string;source_kind:SourceKind;
  published_at:Timestamp;available_at:Timestamp;classified_at:Timestamp;model:string;prompt_version:number;
  relevant:boolean|null;stage:ThreatStage|null;signals:unknown;
}

export async function loadClassifiedStories(promptVersion:number,sinceIso:string):Promise<ClassifiedStory[]>{
  const rows=await queryRows<ClassifiedRow>(`select n.id as news_item_id,c.id as classification_id,n.title,n.url,n.source_name,n.source_kind,
      n.published_at,n.available_at,c.classified_at,c.model,c.prompt_version,c.relevant,c.stage,c.signals
    from public.news_items n
    join public.news_classifications c on c.news_item_id=n.id and c.prompt_version=$1 and c.status='classified'
    where n.published_at >= $2 and not (n.source_slug = any($3::text[]))
    order by n.published_at desc`,[promptVersion,sinceIso,[...UNSCORED_SOURCE_SLUGS]]);
  return rows.map((row)=>({
    newsItemId:row.news_item_id,classificationId:row.classification_id,title:row.title,url:row.url,sourceName:row.source_name,sourceKind:row.source_kind,
    publishedAt:databaseTimestampString(row.published_at),availableAt:databaseTimestampString(row.available_at),classifiedAt:databaseTimestampString(row.classified_at),
    model:row.model,promptVersion:row.prompt_version,relevant:row.relevant===true,stage:row.stage??"speculative",signals:parseSignals(row.signals),
  }));
}

/** What the Threat Index reads, already packed (see packForIndex): full rows only for relevant stories with
 *  signals, and just the three timestamps for every other classified story. Packing in SQL keeps the rest of
 *  each row off the network, which counts against the database's monthly transfer allowance. */
export async function loadIndexPack(promptVersion:number,sinceIso:string):Promise<IndexPack>{
  const scoringFilter="c.relevant is true and jsonb_typeof(c.signals)='array' and jsonb_array_length(c.signals)>0";
  const [scoring,others]=await Promise.all([
    queryRows<ClassifiedRow>(`select n.id as news_item_id,c.id as classification_id,n.title,n.url,n.source_name,n.source_kind,
        n.published_at,n.available_at,c.classified_at,c.model,c.prompt_version,c.relevant,c.stage,c.signals
      from public.news_items n
      join public.news_classifications c on c.news_item_id=n.id and c.prompt_version=$1 and c.status='classified'
      where n.published_at >= $2 and not (n.source_slug = any($3::text[])) and ${scoringFilter}
      order by n.published_at desc`,[promptVersion,sinceIso,[...UNSCORED_SOURCE_SLUGS]]),
    queryRows<{published_at:Timestamp;available_at:Timestamp;classified_at:Timestamp}>(`select n.published_at,n.available_at,c.classified_at
      from public.news_items n
      join public.news_classifications c on c.news_item_id=n.id and c.prompt_version=$1 and c.status='classified'
      where n.published_at >= $2 and not (n.source_slug = any($3::text[])) and not (${scoringFilter})`,[promptVersion,sinceIso,[...UNSCORED_SOURCE_SLUGS]]),
  ]);
  return {
    scoring:scoring.map((row)=>({
      newsItemId:row.news_item_id,classificationId:row.classification_id,title:row.title,url:row.url,sourceName:row.source_name,sourceKind:row.source_kind,
      publishedAt:databaseTimestampString(row.published_at),availableAt:databaseTimestampString(row.available_at),classifiedAt:databaseTimestampString(row.classified_at),
      model:row.model,promptVersion:row.prompt_version,relevant:true,stage:row.stage??"speculative",signals:parseSignals(row.signals),
    })),
    others:others.map((row)=>[databaseTimestampString(row.published_at),databaseTimestampString(row.available_at),databaseTimestampString(row.classified_at)]),
  };
}

/** Stories in the window that have no successful classification yet (pending or refused). */
export async function countUnclassifiedSince(promptVersion:number,sinceIso:string,asOfIso:string):Promise<number>{
  const rows=await queryRows<{count:string|number}>(`select count(*) as count
    from public.news_items n
    where n.published_at >= $2 and n.published_at <= $3 and n.available_at <= $3 and not (n.source_slug = any($4::text[]))
      and not exists (select 1 from public.news_classifications c where c.news_item_id=n.id and c.prompt_version=$1 and c.status='classified' and c.classified_at <= $3)`,[promptVersion,sinceIso,asOfIso,[...UNSCORED_SOURCE_SLUGS]]);
  return Number(rows[0]?.count??0);
}

export async function insertThreatSnapshot(result:ThreatIndexResult,input:{computedAt:string;promptVersion:number}):Promise<boolean>{
  const inserted=await queryRows<{id:string}>(`insert into public.threat_index_snapshots
    (as_of,computed_at,definition_version,prompt_version,window_days,score,level,confidence,components,contributions,inputs,explanation)
    values ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10::jsonb,$11::jsonb,$12)
    on conflict (as_of,definition_version,prompt_version) do nothing
    returning id`,
  [result.asOf,input.computedAt,result.version,input.promptVersion,result.windowDays,result.score,result.level,result.confidence,
    JSON.stringify(result.components.map(({topStories:_topStories,...component})=>component)),
    JSON.stringify(result.contributions),
    JSON.stringify({counts:result.counts,breadthScore:result.breadthScore,peakScore:result.peakScore,peakCategory:result.peakCategory,classificationIds:[...new Set(result.contributions.map((item)=>item.classificationId))]}),
    result.explanation]);
  return inserted.length>0;
}

export interface ThreatSnapshotPoint {asOf:string;score:number|null;level:string;confidence:number}

export async function listThreatSnapshots(definitionVersion:number,promptVersion:number,sinceIso:string):Promise<ThreatSnapshotPoint[]>{
  const rows=await queryRows<{as_of:Timestamp;score:string|number|null;level:string;confidence:string|number}>(`select as_of,score,level,confidence
    from public.threat_index_snapshots
    where definition_version=$1 and prompt_version=$2 and as_of >= $3
    order by as_of`,[definitionVersion,promptVersion,sinceIso]);
  return rows.map((row)=>({asOf:databaseTimestampString(row.as_of),score:row.score===null?null:Number(row.score),level:row.level,confidence:Number(row.confidence)}));
}

export interface NewsDeskRow {
  id:string;url:string;title:string;summary:string|null;sourceName:string;sourceKind:SourceKind;publishedAt:string;availableAt:string;
  /** The publisher's own feed image, or null when its feed had none. */
  imageUrl:string|null;
  /** True for a story with no threat signal that is listed because it announces a launch from a frontier AI lab
   *  (lib/news/ai-launch.ts). Absent on every other story. */
  aiLaunch?:boolean;
  /** The publisher's own description from its article page (og:description) and when the page was read, for stories
   *  whose feed gave no usable summary. Null when the page was not read or offered none. */
  pageDescription:null|{text:string;readAt:string};
  classification:null|{status:"classified"|"refused";model:string;classifiedAt:string;relevant:boolean|null;stage:ThreatStage|null;domains:string[];signals:ThreatSignal[];entities:string[];neutralSummary:string|null;economicRelevance:string|null};
}

// The article-page columns arrive with migration 202612270027. Until it is applied, stories are read without them
// (Postgres 42703: undefined column), so a deploy that runs ahead of the migration still shows the news.
const PAGE_COLUMNS="n.image_url,n.page_description,n.image_checked_at as page_read_at";
const NO_PAGE_COLUMNS="n.image_url,null::text as page_description,null::timestamptz as page_read_at";
type DeskColumns=typeof PAGE_COLUMNS|typeof NO_PAGE_COLUMNS;

async function deskRowsOrWithoutPage(promptVersion:number,sinceIso:string,limit:number,relevantOnly:boolean,storyIds:readonly string[]|null=null,withLaunches=false):Promise<NewsDeskRow[]>{
  try{ return await deskRows(promptVersion,sinceIso,limit,relevantOnly,PAGE_COLUMNS,storyIds,withLaunches); }
  catch(error){
    if((error as {code?:string})?.code!=="42703"&&!/page_description/.test(String((error as Error)?.message)))throw error;
    return deskRows(promptVersion,sinceIso,limit,relevantOnly,NO_PAGE_COLUMNS,storyIds,withLaunches);
  }
}

/** The newest stories since a date. relevantOnly keeps threat signals only; withLaunches (with relevantOnly) also
 *  keeps classified stories whose headline announces a frontier AI lab launch (lib/news/ai-launch.ts). */
export async function loadNewsDesk(promptVersion:number,sinceIso:string,limit:number,relevantOnly=false,withLaunches=false):Promise<NewsDeskRow[]>{
  return deskRowsOrWithoutPage(promptVersion,sinceIso,limit,relevantOnly,null,withLaunches);
}

/** One stored story with its classification, or null when the id is unknown. */
export async function loadNewsStory(promptVersion:number,id:string):Promise<NewsDeskRow|null>{
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))return null;
  const rows=await deskRowsOrWithoutPage(promptVersion,"1970-01-01T00:00:00Z",1,false,[id]);
  return rows[0]??null;
}

/** Stored stories by id, with their classifications, in no particular order; unknown ids are skipped. */
export async function loadNewsStories(promptVersion:number,ids:readonly string[]):Promise<NewsDeskRow[]>{
  const valid=ids.filter((id)=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id));
  if(valid.length===0)return [];
  return deskRowsOrWithoutPage(promptVersion,"1970-01-01T00:00:00Z",valid.length,false,valid);
}

/** A relevant story reduced to what the News desk header counts: no summaries, URLs or rationales. */
export interface DeskVolumeRow {title:string;sourceName:string;publishedAt:string;domains:string[];signals:{category:string;severity:number}[]}

/** Every story the classifier marked relevant since a date (and, with withLaunches, every frontier AI lab launch), reduced to the fields the desk's day chart, story count
 *  and topic counts need. The desk itself lists only the newest stories, so these counts come from this read. Hidden
 *  stories are dropped by title here; the full rule also reads summaries, which this read leaves out to stay small. */
export async function loadDeskVolume(promptVersion:number,sinceIso:string,withLaunches=false):Promise<DeskVolumeRow[]>{
  const rows=await queryRows<{title:string;source_name:string;published_at:Timestamp;domains:unknown;signals:unknown}>(`select n.title,n.source_name,n.published_at,c.domains,
      (select coalesce(jsonb_agg(jsonb_build_object('category',s->'category','severity',s->'severity')),'[]'::jsonb) from jsonb_array_elements(c.signals) s) as signals
    from public.news_items n
    join public.news_classifications c on c.news_item_id=n.id and c.prompt_version=$1
    where n.published_at >= $2 and c.status='classified' and (c.relevant or ($3::boolean and n.title ~* $4 and n.title ~* $5))
    order by n.published_at desc`,[promptVersion,sinceIso,withLaunches,AI_LAUNCH_SQL.names,AI_LAUNCH_SQL.words]);
  const strings=(value:unknown)=>Array.isArray(value)?value.filter((item):item is string=>typeof item==="string"):[];
  return rows.filter((row)=>!isSexualizedContent(row.title,null)).map((row)=>({
    title:row.title,sourceName:row.source_name,publishedAt:databaseTimestampString(row.published_at),domains:strings(row.domains),
    signals:parseSignals(row.signals).map(({category,severity})=>({category,severity})),
  }));
}

async function deskRows(promptVersion:number,sinceIso:string,limit:number,relevantOnly:boolean,columns:DeskColumns,storyIds:readonly string[]|null=null,withLaunches=false):Promise<NewsDeskRow[]>{
  const rows=await queryRows<Parameters<typeof mapItem>[0]&{status:"classified"|"refused"|null;model:string|null;classified_at:Timestamp|null;relevant:boolean|null;stage:ThreatStage|null;domains:unknown;signals:unknown;entities:unknown;neutral_summary:string|null;economic_relevance:string|null;page_description:string|null;page_read_at:Timestamp|null}>(`select n.id,n.url,n.source_name,n.source_kind,n.title,n.summary,n.published_at,n.available_at,${columns},
      c.status,c.model,c.classified_at,c.relevant,c.stage,c.domains,c.signals,c.entities,c.neutral_summary,c.economic_relevance
    from public.news_items n
    left join public.news_classifications c on c.news_item_id=n.id and c.prompt_version=$1
    where n.published_at >= $2 and ($5::uuid[] is null or n.id=any($5::uuid[]))
      and ($4::boolean is false or (c.status='classified' and (c.relevant or ($6::boolean and n.title ~* $7 and n.title ~* $8))))
    order by n.published_at desc
    limit $3`,[promptVersion,sinceIso,limit,relevantOnly,storyIds?[...storyIds]:null,withLaunches,AI_LAUNCH_SQL.names,AI_LAUNCH_SQL.words]);
  const strings=(value:unknown)=>Array.isArray(value)?value.filter((item):item is string=>typeof item==="string"):[];
  // Stored stories are kept, but sexualized ones are never shown: lib/content/sexual-content.ts.
  return rows.filter((row)=>!isSexualizedContent(row.title,row.summary,row.neutral_summary,row.page_description)).map((row)=>({
    ...mapItem(row),
    ...(row.status==="classified"&&row.relevant===false&&isAiLaunchHeadline(row.title)?{aiLaunch:true}:{}),
    pageDescription:row.page_description&&row.page_read_at?{text:row.page_description,readAt:databaseTimestampString(row.page_read_at)}:null,
    classification:row.status===null?null:{status:row.status,model:row.model??"",classifiedAt:row.classified_at?databaseTimestampString(row.classified_at):"",relevant:row.relevant,stage:row.stage,domains:strings(row.domains),signals:parseSignals(row.signals),entities:strings(row.entities),neutralSummary:row.neutral_summary,economicRelevance:row.economic_relevance},
  }));
}

export interface IngestionStatus {provider:string;startedAt:string;completedAt:string|null;status:string;successful:number;failed:number;written:number;errors:{source:string;message:string}[]}

export async function latestIngestionRun(provider:string):Promise<IngestionStatus|null>{
  const rows=await queryRows<{provider:string;started_at:Timestamp;completed_at:Timestamp|null;status:string;successful_series:number;failed_series:number;observations_written:number;errors:unknown}>(`select provider,started_at,completed_at,status,successful_series,failed_series,observations_written,errors
    from public.ingestion_runs where provider=$1 and completed_at is not null order by started_at desc limit 1`,[provider]);
  const row=rows[0];
  if(!row)return null;
  const errors=Array.isArray(row.errors)?row.errors.flatMap((item)=>item&&typeof item==="object"&&"source" in item?[{source:String((item as Record<string,unknown>).source),message:String((item as Record<string,unknown>).message??"")}]:[]):[];
  return {provider:row.provider,startedAt:databaseTimestampString(row.started_at),completedAt:row.completed_at?databaseTimestampString(row.completed_at):null,status:row.status,successful:row.successful_series,failed:row.failed_series,written:row.observations_written,errors};
}

/** Recent stored headlines for the tracker, regardless of threat relevance. */
export async function loadRecentHeadlines(sinceIso:string,asOfIso:string,limit:number):Promise<StoredNewsItem[]>{
  const rows=await queryRows<Parameters<typeof mapItem>[0]>(`select id,url,source_name,source_kind,title,summary,published_at,available_at
    from public.news_items where published_at >= $1 and available_at <= $2
    order by published_at desc limit $3`,[sinceIso,asOfIso,limit]);
  return rows.map(mapItem);
}

/** Recent headlines' text for matching companies and people, without URLs (the largest field: aggregator links run
 *  to hundreds of characters). Fetch the URLs of the few stories shown with headlineUrls. */
export async function loadRecentHeadlineTexts(sinceIso:string,limit:number):Promise<{id:string;title:string;summary:string|null;sourceName:string;publishedAt:string}[]>{
  const rows=await queryRows<{id:string;title:string;summary:string|null;source_name:string;published_at:Timestamp}>(`select id,title,summary,source_name,published_at
    from public.news_items where published_at >= $1 and available_at <= now()
    order by published_at desc limit $2`,[sinceIso,limit]);
  return rows.filter((row)=>!isSexualizedContent(row.title,row.summary)).map((row)=>({id:row.id,title:row.title,summary:row.summary,sourceName:row.source_name,publishedAt:databaseTimestampString(row.published_at)}));
}

/** The stored URL of each story id; unknown ids are left out. */
export async function headlineUrls(ids:readonly string[]):Promise<Map<string,string>>{
  const valid=[...new Set(ids)].filter((id)=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id));
  if(!valid.length)return new Map();
  const rows=await queryRows<{id:string;url:string}>(`select id,url from public.news_items where id=any($1::uuid[])`,[valid]);
  return new Map(rows.map((row)=>[row.id,row.url]));
}

/** Headlines whose title or summary contains any of the given ILIKE patterns, newest first. */
export async function loadHeadlinesLike(patterns:readonly string[],sinceIso:string,asOfIso:string,limit:number):Promise<StoredNewsItem[]>{
  if(!patterns.length)return [];
  const rows=await queryRows<Parameters<typeof mapItem>[0]>(`select id,url,source_name,source_kind,title,summary,published_at,available_at,image_url
    from public.news_items where published_at >= $1 and available_at <= $2 and (title ilike any($3::text[]) or summary ilike any($3::text[]))
    order by published_at desc limit $4`,[sinceIso,asOfIso,[...patterns],limit]);
  return rows.filter((row)=>!isSexualizedContent(row.title,row.summary)).map(mapItem);
}

/** When headline collection began: the earliest time any stored headline became available. */
export async function firstHeadlineAvailableAt():Promise<string|null>{
  const rows=await queryRows<{first:Timestamp|null}>(`select min(available_at) as first from public.news_items`,[]);
  return rows[0]?.first?databaseTimestampString(rows[0].first):null;
}
