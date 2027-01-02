import "server-only";
import {randomUUID} from "node:crypto";
import {getDatabase,queryRows} from "@/lib/db/server";
import type {Content,MediaType} from "./content";
import type {MediaRecord} from "./media-preview";
import type {ImportItem,PostedRecord} from "./posted";
import type {Flag} from "./rules";
import {isApproved,latestVersion,postState,type Decision,type DecisionRef,type PostState,type PublicationRef,type VersionRef,type WithdrawalRef} from "./status";

// Database access for the post-approval app (tables from migration 202701010029_social_review.sql). Versions,
// decisions and publication reports are only ever inserted: nothing here updates or deletes them.

export interface StoredMedia extends MediaRecord{storedAt:string}
export interface StoredVersion extends VersionRef{content:Content;flags:Flag[];note:string|null}
export interface PostBundle{
  id:string;label:string;createdAt:string;state:PostState;
  versions:StoredVersion[];decisions:DecisionRef[];publications:PublicationRef[];withdrawals:WithdrawalRef[];sentVersionIds:Set<string>;
  latest:StoredVersion;
  /** Stored media for every file any version names, by SHA-256. A file missing here was never uploaded. */
  media:Record<string,StoredMedia>;
}

type MediaRow={sha256:string;mime:MediaType;bytes:string;width:number;height:number;duration_ms:number|null;
  preview_mime:MediaType;preview_sha256:string;preview_bytes:number;stored_at:string};
const MEDIA_COLUMNS="sha256,mime,bytes::text as bytes,width,height,duration_ms,preview_mime,preview_sha256,preview_bytes,stored_at::text as stored_at";
const toMedia=(r:MediaRow):StoredMedia=>({sha256:r.sha256,mime:r.mime,bytes:Number(r.bytes),width:r.width,height:r.height,durationMs:r.duration_ms,
  preview:{mime:r.preview_mime,bytes:r.preview_bytes,sha256:r.preview_sha256},exact:r.preview_sha256===r.sha256,storedAt:r.stored_at});

/**
 * Stores checked media with its preview bytes. A file already stored under that SHA-256 is never replaced, so what
 * the owner saw stays what was stored: the existing record comes back with created false.
 */
export async function saveMedia(m:MediaRecord,previewBytes:Uint8Array):Promise<{media:StoredMedia;created:boolean}>{
  const rows=await queryRows<MediaRow>(`insert into public.social_media (sha256,mime,bytes,width,height,duration_ms,preview,preview_mime,preview_sha256,preview_bytes)
    values ($1,$2,$3,$4,$5,$6,decode($7,'base64'),$8,$9,$10) on conflict (sha256) do nothing returning ${MEDIA_COLUMNS}`,
  [m.sha256,m.mime,m.bytes,m.width,m.height,m.durationMs,Buffer.from(previewBytes).toString("base64"),m.preview.mime,m.preview.sha256,m.preview.bytes]);
  if(rows[0])return {media:toMedia(rows[0]),created:true};
  const existing=(await mediaBySha([m.sha256])).get(m.sha256);
  if(!existing)throw new Error("Media insert returned nothing");
  return {media:existing,created:false};
}

export async function mediaBySha(shas:string[]):Promise<Map<string,StoredMedia>>{
  if(!shas.length)return new Map();
  const rows=await queryRows<MediaRow>(`select ${MEDIA_COLUMNS} from public.social_media where sha256 = any($1::text[])`,[[...new Set(shas)]]);
  return new Map(rows.map((r)=>[r.sha256,toMedia(r)]));
}

/** The stored bytes to show for a file: the file itself, or its preview. */
export async function mediaPreview(sha256:string):Promise<{mime:MediaType;bytes:Buffer}|null>{
  const [row]=await queryRows<{preview_mime:MediaType;preview:string}>(
    "select preview_mime,encode(preview,'base64') as preview from public.social_media where sha256=$1",[sha256]);
  return row?{mime:row.preview_mime,bytes:Buffer.from(row.preview,"base64")}:null;
}

/** Part of the stored bytes, both ends included, so a video request doesn't read the whole clip. */
export async function mediaPreviewPart(sha256:string,start:number,end:number):Promise<Buffer|null>{
  const [row]=await queryRows<{part:string}>("select encode(substring(preview from $2::int for $3::int),'base64') as part from public.social_media where sha256=$1",[sha256,start+1,end-start+1]);
  return row?Buffer.from(row.part,"base64"):null;
}

type VersionRow={id:string;post_id:string;number:number;content:Content;content_hash:string;flags:Flag[];note:string|null;created_at:string};
const VERSION_COLUMNS="id,post_id,number,content,content_hash,flags,note,created_at::text as created_at";
const toVersion=(r:VersionRow):StoredVersion=>({id:r.id,postId:r.post_id,number:r.number,content:r.content,contentHash:r.content_hash,flags:r.flags,note:r.note,createdAt:r.created_at});

export async function createPost(label:string,content:Content,hash:string,flags:Flag[],note:string|null):Promise<StoredVersion>{
  const sql=getDatabase();
  const postId=randomUUID(),versionId=randomUUID();
  const results=await sql.transaction([
    sql.query("insert into public.social_posts (id,label) values ($1,$2)",[postId,label]),
    sql.query(`insert into public.social_versions (id,post_id,number,content,content_hash,flags,note) values ($1,$2,1,$3::jsonb,$4,$5::jsonb,$6) returning ${VERSION_COLUMNS}`,
      [versionId,postId,JSON.stringify(content),hash,JSON.stringify(flags),note]),
  ]);
  return toVersion((results[1] as VersionRow[])[0]);
}

/** Adds the next version of a post. Returns null if the post doesn't exist. */
export async function addVersion(postId:string,content:Content,hash:string,flags:Flag[],note:string|null):Promise<StoredVersion|null>{
  const rows=await queryRows<VersionRow>(`insert into public.social_versions (post_id,number,content,content_hash,flags,note)
    select p.id,coalesce((select max(number) from public.social_versions where post_id=p.id),0)+1,$2::jsonb,$3,$4::jsonb,$5
    from public.social_posts p where p.id=$1::uuid returning ${VERSION_COLUMNS}`,[postId,JSON.stringify(content),hash,JSON.stringify(flags),note]);
  return rows[0]?toVersion(rows[0]):null;
}

/**
 * The owner's edit-then-accept: adds the owner's copy as the next version and accepts it, in one transaction. The
 * version is only added while `basedOnNumber` is still the post's newest, so an edit made on a page that a newer
 * submission has overtaken changes nothing. Returns null in that case.
 */
export async function addOwnerVersionAccepted(v:{postId:string;basedOnNumber:number;content:Content;hash:string;flags:Flag[];note:string;decidedBy:string}):Promise<StoredVersion|null>{
  const sql=getDatabase();
  const versionId=randomUUID();
  try{
    const results=await sql.transaction([
      sql.query(`insert into public.social_versions (id,post_id,number,content,content_hash,flags,note)
        select $1::uuid,$2::uuid,$3::int+1,$4::jsonb,$5,$6::jsonb,$7
        where (select max(number) from public.social_versions where post_id=$2::uuid)=$3::int returning ${VERSION_COLUMNS}`,
      [versionId,v.postId,v.basedOnNumber,JSON.stringify(v.content),v.hash,JSON.stringify(v.flags),v.note]),
      // Fails on the foreign key, and so undoes the whole transaction, when the insert above added nothing.
      sql.query("insert into public.social_decisions (version_id,content_hash,decision,change_request,decided_by) values ($1::uuid,$2,'accept',null,$3::uuid)",
        [versionId,v.hash,v.decidedBy]),
    ]);
    const row=(results[0] as VersionRow[])[0];
    return row?toVersion(row):null;
  }catch(error){
    if(error instanceof Error&&/foreign key|social_versions_post_id_number_key|duplicate key/i.test(error.message))return null;
    throw error;
  }
}

type DecisionRow={version_id:string;content_hash:string;decision:Decision;change_request:string|null;decided_at:string;decided_by:string};
type PublicationRow={version_id:string;content_hash:string;platform:string;url:string|null;reported_at:string};

/** Posts with every version, decision, publication report and review email, in the order the ids are given. */
export async function loadPosts(postIds:string[]):Promise<PostBundle[]>{
  if(!postIds.length)return [];
  const [posts,versions,decisions,publications,sent,withdrawn]=await Promise.all([
    queryRows<{id:string;label:string;created_at:string}>("select id,label,created_at::text as created_at from public.social_posts where id = any($1::uuid[])",[postIds]),
    queryRows<VersionRow>(`select ${VERSION_COLUMNS} from public.social_versions where post_id = any($1::uuid[]) order by number`,[postIds]),
    queryRows<DecisionRow>(`select d.version_id,d.content_hash,d.decision,d.change_request,d.decided_at::text as decided_at,d.decided_by::text as decided_by
      from public.social_decisions d join public.social_versions v on v.id=d.version_id where v.post_id = any($1::uuid[]) order by d.decided_at`,[postIds]),
    queryRows<PublicationRow>(`select p.version_id,p.content_hash,p.platform,p.url,p.reported_at::text as reported_at
      from public.social_publications p join public.social_versions v on v.id=p.version_id where v.post_id = any($1::uuid[]) order by p.reported_at`,[postIds]),
    queryRows<{version_id:string}>(`select distinct i.version_id from public.social_batch_items i join public.social_versions v on v.id=i.version_id
      where v.post_id = any($1::uuid[])`,[postIds]),
    queryRows<{version_id:string;reason:string;withdrawn_at:string}>(`select w.version_id,w.reason,w.withdrawn_at::text as withdrawn_at
      from public.social_withdrawals w join public.social_versions v on v.id=w.version_id where v.post_id = any($1::uuid[]) order by w.withdrawn_at`,[postIds]),
  ]);
  const allWithdrawals:WithdrawalRef[]=withdrawn.map((w)=>({versionId:w.version_id,reason:w.reason,withdrawnAt:w.withdrawn_at}));
  const allVersions=versions.map(toVersion);
  const allDecisions:DecisionRef[]=decisions.map((d)=>({versionId:d.version_id,contentHash:d.content_hash,decision:d.decision,changeRequest:d.change_request,decidedAt:d.decided_at,decidedBy:d.decided_by}));
  const allPublications:PublicationRef[]=publications.map((p)=>({versionId:p.version_id,contentHash:p.content_hash,platform:p.platform,url:p.url,reportedAt:p.reported_at}));
  const sentVersionIds=new Set(sent.map((s)=>s.version_id));
  const media=Object.fromEntries(await mediaBySha(allVersions.flatMap((v)=>v.content.media.map((m)=>m.sha256))));
  const byId=new Map(posts.map((p)=>[p.id,p]));
  return postIds.flatMap((id)=>{
    const post=byId.get(id);
    const mine=allVersions.filter((v)=>v.postId===id);
    const latest=latestVersion(mine,id);
    if(!post||!latest)return [];
    const ids=new Set(mine.map((v)=>v.id));
    return [{id,label:post.label,createdAt:post.created_at,versions:mine,latest,sentVersionIds,media,
      decisions:allDecisions.filter((d)=>ids.has(d.versionId)),publications:allPublications.filter((p)=>ids.has(p.versionId)),
      withdrawals:allWithdrawals.filter((w)=>ids.has(w.versionId)),
      state:postState(id,mine,allDecisions,sentVersionIds,allPublications,allWithdrawals)}];
  });
}

/** The review queue: posts still open, plus those decided or posted in the last `days` days, by planned time. */
export async function listRecentPostIds(days=14,limit=200):Promise<string[]>{
  const rows=await queryRows<{id:string}>(`select p.id from public.social_posts p
    join lateral (select content,created_at from public.social_versions v where v.post_id=p.id order by number desc limit 1) lv on true
    where p.created_at >= now() - ($1::int * interval '1 day') or (lv.content->>'plannedAt')::timestamptz >= now() - ($1::int * interval '1 day')
    order by (lv.content->>'plannedAt')::timestamptz asc limit $2`,[days,limit]);
  return rows.map((r)=>r.id);
}

export async function versionsById(ids:string[]):Promise<StoredVersion[]>{
  if(!ids.length)return [];
  return (await queryRows<VersionRow>(`select ${VERSION_COLUMNS} from public.social_versions where id = any($1::uuid[])`,[ids])).map(toVersion);
}

export async function versionsByHash(hash:string):Promise<StoredVersion[]>{
  return (await queryRows<VersionRow>(`select ${VERSION_COLUMNS} from public.social_versions where content_hash=$1 order by created_at`,[hash])).map(toVersion);
}

/** Records a batch of versions sent for review, in the order given. */
export async function createBatch(versionIds:string[]):Promise<string>{
  const sql=getDatabase();
  const batchId=randomUUID();
  await sql.transaction([
    sql.query("insert into public.social_batches (id) values ($1)",[batchId]),
    ...versionIds.map((versionId,position)=>sql.query("insert into public.social_batch_items (batch_id,version_id,position) values ($1,$2::uuid,$3)",[batchId,versionId,position])),
  ]);
  return batchId;
}

export async function recordBatchEmail(batchId:string,result:string,sent:boolean):Promise<void>{
  await queryRows("update public.social_batches set email_result=$2,emailed_at=case when $3 then now() else null end where id=$1::uuid",[batchId,result.slice(0,200),sent]);
}

export async function batchEmailsSince(hours:number):Promise<number>{
  const rows=await queryRows<{n:number}>("select count(*)::int as n from public.social_batches where emailed_at >= now() - ($1::int * interval '1 hour')",[hours]);
  return rows[0]?.n??0;
}

export async function getBatch(batchId:string):Promise<{id:string;createdAt:string;emailedAt:string|null;emailResult:string|null;versionIds:string[]}|null>{
  const [batch]=await queryRows<{id:string;created_at:string;emailed_at:string|null;email_result:string|null}>(
    "select id,created_at::text as created_at,emailed_at::text as emailed_at,email_result from public.social_batches where id=$1::uuid",[batchId]);
  if(!batch)return null;
  const items=await queryRows<{version_id:string}>("select version_id from public.social_batch_items where batch_id=$1::uuid order by position",[batchId]);
  return {id:batch.id,createdAt:batch.created_at,emailedAt:batch.emailed_at,emailResult:batch.email_result,versionIds:items.map((i)=>i.version_id)};
}

export async function insertDecision(d:{versionId:string;contentHash:string;decision:Decision;changeRequest:string|null;decidedBy:string}):Promise<void>{
  await queryRows("insert into public.social_decisions (version_id,content_hash,decision,change_request,decided_by) values ($1::uuid,$2,$3,$4,$5::uuid)",
    [d.versionId,d.contentHash,d.decision,d.changeRequest,d.decidedBy]);
}

export interface DecisionFeedItem extends DecisionRef{postId:string;label:string;versionNumber:number;stillCurrent:boolean}

/** Decisions made since a time, oldest first, each marked with whether it still stands. */
export async function decisionsSince(since:Date,limit=200):Promise<DecisionFeedItem[]>{
  const rows=await queryRows<DecisionRow&{post_id:string;label:string;number:number}>(`select d.version_id,d.content_hash,d.decision,d.change_request,
      d.decided_at::text as decided_at,d.decided_by::text as decided_by,v.post_id,p.label,v.number
    from public.social_decisions d join public.social_versions v on v.id=d.version_id join public.social_posts p on p.id=v.post_id
    where d.decided_at > $1 order by d.decided_at limit $2`,[since.toISOString(),limit]);
  const bundles=new Map((await loadPosts([...new Set(rows.map((r)=>r.post_id))])).map((b)=>[b.id,b]));
  return rows.map((r)=>{
    const bundle=bundles.get(r.post_id);
    const current=bundle?.latest.id===r.version_id&&bundle.decisions.filter((d)=>d.versionId===r.version_id).at(-1)?.decidedAt===r.decided_at;
    return {versionId:r.version_id,contentHash:r.content_hash,decision:r.decision,changeRequest:r.change_request,decidedAt:r.decided_at,decidedBy:r.decided_by,
      postId:r.post_id,label:r.label,versionNumber:r.number,stillCurrent:Boolean(current)};
  });
}

/** Whether a version is approved right now, with its post, for the pre-posting check. */
export async function approvalOf(version:StoredVersion):Promise<{approved:boolean;bundle:PostBundle|null}>{
  const [bundle]=await loadPosts([version.postId]);
  if(!bundle)return {approved:false,bundle:null};
  return {approved:isApproved(version,bundle.versions,bundle.decisions,bundle.withdrawals),bundle};
}

/**
 * Withdraws a post by naming its newest version, only while that version is still the newest. Returns null when a
 * newer version arrived first.
 */
export async function insertWithdrawal(w:{postId:string;versionId:string;reason:string}):Promise<WithdrawalRef|null>{
  const rows=await queryRows<{version_id:string;reason:string;withdrawn_at:string}>(`insert into public.social_withdrawals (version_id,reason)
    select v.id,$3 from public.social_versions v where v.id=$2::uuid and v.post_id=$1::uuid
      and v.number=(select max(number) from public.social_versions where post_id=$1::uuid)
    returning version_id,reason,withdrawn_at::text as withdrawn_at`,[w.postId,w.versionId,w.reason]);
  return rows[0]?{versionId:rows[0].version_id,reason:rows[0].reason,withdrawnAt:rows[0].withdrawn_at}:null;
}

/** Records that a version went live on a platform. The same report sent again adds nothing. */
export async function insertPublication(p:{versionId:string;contentHash:string;platform:string;url:string|null}):Promise<void>{
  await queryRows(`insert into public.social_publications (version_id,content_hash,platform,url) select $1::uuid,$2,$3,$4::text
    where not exists (select 1 from public.social_publications where version_id=$1::uuid and platform=$3 and url is not distinct from $4::text)`,[p.versionId,p.contentHash,p.platform,p.url]);
}

type PostedRow={id:string;platform:PostedRecord["platform"];url:string;posted_on:string;posted_at:string|null;label:string;kind:PostedRecord["kind"];
  series:PostedRecord["series"];caption:string|null;ai_label:boolean|null;media_sha256:string|null;version_id:string|null;source:"app"|"import";removed_at:string|null};
const POSTED_COLUMNS="id,platform,url,posted_on::text as posted_on,posted_at::text as posted_at,label,kind,series,caption,ai_label,media_sha256,version_id,source,removed_at::text as removed_at";
const toPosted=(r:PostedRow):PostedRecord=>({id:r.id,platform:r.platform,url:r.url,postedOn:r.posted_on,postedAt:r.posted_at,label:r.label,kind:r.kind,
  series:r.series,caption:r.caption,aiLabel:r.ai_label,mediaSha256:r.media_sha256,versionId:r.version_id,source:r.source,removedAt:r.removed_at});

/**
 * Adds imported posts, or updates an imported post with the same URL (to correct it or mark it removed). Posts the
 * app recorded are never changed here. Returns what happened to each URL.
 */
export async function upsertImported(items:ImportItem[]):Promise<{url:string;result:"added"|"updated"|"kept (recorded by the app)"}[]>{
  const out:{url:string;result:"added"|"updated"|"kept (recorded by the app)"}[]=[];
  for(const i of items){
    const rows=await queryRows<{inserted:boolean}>(`insert into public.social_posted (platform,url,posted_on,posted_at,label,kind,series,caption,ai_label,media_sha256,source,removed_at)
      values ($1,$2,$3::date,$4::timestamptz,$5,$6,$7,$8,$9,$10,'import',$11::timestamptz)
      on conflict (url) do update set platform=excluded.platform,posted_on=excluded.posted_on,posted_at=excluded.posted_at,label=excluded.label,kind=excluded.kind,
        series=excluded.series,caption=excluded.caption,ai_label=excluded.ai_label,media_sha256=excluded.media_sha256,removed_at=excluded.removed_at
      where social_posted.source='import'
      returning (xmax = 0) as inserted`,
    [i.platform,i.url,i.postedOn,i.postedAt,i.label,i.kind,i.series,i.caption,i.aiLabel,i.mediaSha256,i.removedAt]);
    out.push({url:i.url,result:rows.length===0?"kept (recorded by the app)":rows[0].inserted?"added":"updated"});
  }
  return out;
}

/**
 * Records a post made through the app, from its approved version. A URL already recorded is left as it is, except that
 * with timeKnown its posting time is corrected.
 */
export async function recordAppPost(p:Omit<PostedRecord,"id"|"source"|"removedAt">,timeKnown=false):Promise<void>{
  await queryRows(`insert into public.social_posted (platform,url,posted_on,posted_at,label,kind,series,caption,ai_label,media_sha256,version_id,source)
    values ($1,$2,$3::date,$4::timestamptz,$5,$6,$7,$8,$9,$10,$11::uuid,'app')
    on conflict (url) do update set posted_on=excluded.posted_on,posted_at=excluded.posted_at
      where $12::boolean and social_posted.source='app' and social_posted.version_id=excluded.version_id`,
  [p.platform,p.url,p.postedOn,p.postedAt,p.label.slice(0,120),p.kind,p.series,p.caption,p.aiLabel,p.mediaSha256,p.versionId,timeKnown]);
}

/** Every recorded post, newest first, at most `limit`. */
export async function listPosted(limit=2000):Promise<PostedRecord[]>{
  const rows=await queryRows<PostedRow>(`select ${POSTED_COLUMNS} from public.social_posted order by posted_on desc, posted_at desc nulls last limit $1`,[limit]);
  return rows.map(toPosted);
}

/** One recorded post, or null. */
export async function postedById(id:string):Promise<PostedRecord|null>{
  const [row]=await queryRows<PostedRow>(`select ${POSTED_COLUMNS} from public.social_posted where id=$1::uuid`,[id]);
  return row?toPosted(row):null;
}

/** A live post the owner chose to delete that is still up (migration 202701020036). */
export interface Takedown{id:string;postedId:string;platform:PostedRecord["platform"];url:string;label:string;requestedAt:string;detail:string|null}

/** Open requests, oldest first. Throws while the table is missing, which hides Delete. */
export async function openTakedowns():Promise<Takedown[]>{
  return (await queryRows<{id:string;posted_id:string;platform:PostedRecord["platform"];url:string;label:string;requested_at:string;detail:string|null}>(
    `select t.id,t.posted_id,p.platform,p.url,p.label,t.requested_at::text as requested_at,t.detail from public.social_takedowns t
      join public.social_posted p on p.id=t.posted_id where t.state='requested' order by t.requested_at`))
    .map((r)=>({id:r.id,postedId:r.posted_id,platform:r.platform,url:r.url,label:r.label,requestedAt:r.requested_at,detail:r.detail}));
}

/** Records the owner's choice and returns its id, or null when the post is already removed or already asked for. */
export async function requestTakedown(postedId:string,requestedBy:string):Promise<string|null>{
  const [row]=await queryRows<{id:string}>(`insert into public.social_takedowns (posted_id,state,requested_by)
    select p.id,'requested',$2::uuid from public.social_posted p where p.id=$1::uuid and p.removed_at is null
    on conflict do nothing returning id`,[postedId,requestedBy]);
  return row?.id??null;
}

/** The post is down: closes the request and marks the post removed, together. False when the request isn't open. */
export async function finishTakedown(id:string):Promise<boolean>{
  const rows=await queryRows(`with closed as (update public.social_takedowns set state='done',finished_at=now() where id=$1::uuid and state='requested' returning posted_id)
    update public.social_posted p set removed_at=coalesce(p.removed_at,now()) from closed where p.id=closed.posted_id returning p.id`,[id]);
  return rows.length>0;
}

/** Why it is still up. False when the request isn't open. */
export async function noteTakedown(id:string,detail:string):Promise<boolean>{
  return (await queryRows("update public.social_takedowns set detail=$2 where id=$1::uuid and state='requested' returning id",[id,detail.slice(0,1000)])).length>0;
}

/** The owner keeps the post after all. False when there was no open request. */
export async function cancelTakedown(postedId:string):Promise<boolean>{
  return (await queryRows("update public.social_takedowns set state='canceled',finished_at=now() where posted_id=$1::uuid and state='requested' returning id",[postedId])).length>0;
}

/** Where the app itself can post. */
export type AppPlatform="instagram"|"x";
/**
 * One time the owner scheduled a post, or pressed Post now, to go out through Meta's or X's API (migrations
 * 202701020034 and 202701020035). started means running, or that it never reported back. containerId is Meta's id for a
 * post being made. For X it is set to X_SENDING right before the post is created.
 */
export interface PublishAttempt{id:string;postId:string;versionId:string;contentHash:string;platform:AppPlatform;state:"scheduled"|"started"|"published"|"failed"|"canceled";
  runAt:string;containerId:string|null;detail:string|null;startedAt:string|null}
type AttemptRow={id:string;post_id:string;version_id:string;content_hash:string;platform:AppPlatform;state:PublishAttempt["state"];run_at:string;container_id:string|null;detail:string|null;started_at:string|null};
const ATTEMPT_COLUMNS="id,post_id,version_id,content_hash,platform,state,run_at::text as run_at,container_id,detail,started_at::text as started_at";
const toAttempt=(r:AttemptRow):PublishAttempt=>({id:r.id,postId:r.post_id,versionId:r.version_id,contentHash:r.content_hash,platform:r.platform,state:r.state,runAt:r.run_at,containerId:r.container_id,detail:r.detail,startedAt:r.started_at});

/** The newest try for a post on one platform, or null when there is none. Throws while the table is missing, which hides publishing. */
export async function latestPublishAttempt(postId:string,platform:AppPlatform):Promise<PublishAttempt|null>{
  const [row]=await queryRows<AttemptRow>(`select ${ATTEMPT_COLUMNS} from public.social_publish_attempts where post_id=$1::uuid and platform=$2 order by created_at desc limit 1`,[postId,platform]);
  return row?toAttempt(row):null;
}

/** Ends a schedule that has not started. Returns false when there was none. */
export async function cancelScheduled(postId:string,platform:AppPlatform):Promise<boolean>{
  const rows=await queryRows("update public.social_publish_attempts set state='canceled',finished_at=now() where post_id=$1::uuid and platform=$2 and state='scheduled' returning id",[postId,platform]);
  return rows.length>0;
}

/**
 * Reserves a post: scheduled for runAt, or started at once when runAt is null. It replaces a schedule that has not
 * started. Returns null when a try is running or done (a unique index decides, so two presses at once can't both get
 * it), or when any version of the post was already reported as posted there.
 */
export async function reservePublish(a:{version:StoredVersion;platform:AppPlatform;requestedBy:string;runAt:string|null}):Promise<PublishAttempt|null>{
  await cancelScheduled(a.version.postId,a.platform);
  const [row]=await queryRows<AttemptRow>(`insert into public.social_publish_attempts (post_id,version_id,content_hash,platform,requested_by,run_at,state,started_at)
    select $1::uuid,$2::uuid,$3,$6,$4::uuid,coalesce($5::timestamptz,now()),case when $5::timestamptz is null then 'started' else 'scheduled' end,case when $5::timestamptz is null then now() end
    where not exists (select 1 from public.social_publications p join public.social_versions v on v.id=p.version_id where v.post_id=$1::uuid and p.platform=$6)
    on conflict do nothing returning ${ATTEMPT_COLUMNS}`,[a.version.postId,a.version.id,a.version.contentHash,a.requestedBy,a.runAt,a.platform]);
  return row?toAttempt(row):null;
}

/** Tries the timer has to look at: schedules that are due, and tries still marked started. */
export async function openPublishAttempts(now:Date):Promise<PublishAttempt[]>{
  return (await queryRows<AttemptRow>(`select ${ATTEMPT_COLUMNS} from public.social_publish_attempts
    where state='started' or (state='scheduled' and run_at<=$1::timestamptz) order by run_at`,[now.toISOString()])).map(toAttempt);
}

/** Takes a schedule to run it. Returns null when it was canceled or already taken, so only one run sends it. */
export async function startScheduled(id:string):Promise<PublishAttempt|null>{
  const [row]=await queryRows<AttemptRow>(`update public.social_publish_attempts set state='started',started_at=now() where id=$1::uuid and state='scheduled' returning ${ATTEMPT_COLUMNS}`,[id]);
  return row?toAttempt(row):null;
}

/** For the queue page: each post's newest try on each platform, when it is scheduled, unsettled, or failed in the last 7 days. */
export async function publishAttemptsToShow():Promise<(PublishAttempt&{label:string})[]>{
  const rows=await queryRows<AttemptRow&{label:string}>(`select a.*,p.label from (select distinct on (post_id,platform) ${ATTEMPT_COLUMNS},finished_at from public.social_publish_attempts order by post_id,platform,created_at desc) a
    join public.social_posts p on p.id=a.post_id where a.state in ('scheduled','started') or (a.state='failed' and a.finished_at>now()-interval '7 days') order by a.run_at`);
  return rows.map((r)=>({...toAttempt(r),label:r.label}));
}

/** Stores the container's id. Throws if the try is no longer running, so nothing is published for it. */
export async function setPublishContainer(id:string,containerId:string):Promise<void>{
  const rows=await queryRows("update public.social_publish_attempts set container_id=$2 where id=$1::uuid and state='started' returning id",[id,containerId]);
  if(!rows.length)throw new Error("This publishing try is no longer running");
}

/** Ends a running try. Returns false when it had already ended, so its result is recorded only once. */
export async function finishPublish(id:string,state:"published"|"failed",detail:string|null,mediaId:string|null=null):Promise<boolean>{
  const rows=await queryRows("update public.social_publish_attempts set state=$2,detail=$3,media_id=$4,finished_at=now() where id=$1::uuid and state='started' returning id",
    [id,state,detail?.slice(0,1000)??null,mediaId]);
  return rows.length>0;
}
