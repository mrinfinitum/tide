import "server-only";
import {queryRows} from "@/lib/db/server";

// Database access for the X connection (tables from migration 202701020035_social_x.sql). Every function throws while
// those tables are missing, which callers treat as "X is not set up".

export interface XConnection{userId:string;username:string;accessSealed:string;refreshSealed:string;expiresAt:string;scopes:string;connectedAt:string;checkedAt:string|null}
type ConnectionRow={x_user_id:string;username:string;access_sealed:string;refresh_sealed:string;expires_at:string;scopes:string;connected_at:string;checked_at:string|null};
const CONNECTION_COLUMNS="x_user_id,username,access_sealed,refresh_sealed,expires_at::text as expires_at,scopes,connected_at::text as connected_at,checked_at::text as checked_at";
const toConnection=(r:ConnectionRow):XConnection=>({userId:r.x_user_id,username:r.username,accessSealed:r.access_sealed,refreshSealed:r.refresh_sealed,expiresAt:r.expires_at,
  scopes:r.scopes,connectedAt:r.connected_at,checkedAt:r.checked_at});

export async function xConnection():Promise<XConnection|null>{
  const [row]=await queryRows<ConnectionRow>(`select ${CONNECTION_COLUMNS} from public.social_x_connection`);
  return row?toConnection(row):null;
}

export async function saveConnection(c:{userId:string;username:string;accessSealed:string;refreshSealed:string;expiresAt:string;scopes:string;connectedBy:string}):Promise<void>{
  await queryRows(`insert into public.social_x_connection (x_user_id,username,access_sealed,refresh_sealed,expires_at,scopes,connected_by)
    values ($1,$2,$3,$4,$5::timestamptz,$6,$7::uuid)
    on conflict (only_one) do update set x_user_id=excluded.x_user_id,username=excluded.username,access_sealed=excluded.access_sealed,refresh_sealed=excluded.refresh_sealed,
      expires_at=excluded.expires_at,scopes=excluded.scopes,connected_by=excluded.connected_by,connected_at=now(),refreshing_until=null`,
  [c.userId,c.username,c.accessSealed,c.refreshSealed,c.expiresAt,c.scopes,c.connectedBy]);
}

/** Takes the right to renew the sign-in for 40 seconds. Null when another request has it, or there is no sign-in. */
export async function claimRenewal():Promise<XConnection|null>{
  const [row]=await queryRows<ConnectionRow>(`update public.social_x_connection set refreshing_until=now()+interval '40 seconds'
    where refreshing_until is null or refreshing_until<now() returning ${CONNECTION_COLUMNS}`);
  return row?toConnection(row):null;
}
/** Stores renewed tokens over the ones they replace. Changes nothing if the owner connected again in the meantime. */
export async function saveRenewal(previousRefresh:string,t:{accessSealed:string;refreshSealed:string;expiresAt:string}):Promise<void>{
  await queryRows("update public.social_x_connection set access_sealed=$2,refresh_sealed=$3,expires_at=$4::timestamptz,refreshing_until=null where refresh_sealed=$1",
    [previousRefresh,t.accessSealed,t.refreshSealed,t.expiresAt]);
}
export async function releaseRenewal():Promise<void>{await queryRows("update public.social_x_connection set refreshing_until=null");}
/** Forgets the sign-in. The posts already stored stay. */
export async function removeConnection():Promise<void>{await queryRows("delete from public.social_x_connection");}

export interface XMedia{key:string;type:string;picture:string|null}
export interface XPost{id:string;text:string;postedAt:string;media:XMedia[];missingAt:string|null}
type PostRow={id:string;body:string;posted_at:string;media:XMedia[];missing_at:string|null};

/** Stored posts, newest first. */
export async function storedXPosts(limit=200):Promise<XPost[]>{
  const rows=await queryRows<PostRow>("select id,body,posted_at::text as posted_at,media,missing_at::text as missing_at from public.social_x_posts order by posted_at desc limit $1",[limit]);
  return rows.map((r)=>({id:r.id,text:r.body,postedAt:r.posted_at,media:r.media,missingAt:r.missing_at}));
}
/** Adds posts X reported. One stored before is live again, and takes what X says now. */
export async function saveXPosts(posts:Omit<XPost,"missingAt">[]):Promise<void>{
  if(!posts.length)return;
  await queryRows(`insert into public.social_x_posts (id,body,posted_at,media) select p.id,p.body,p.posted_at::timestamptz,p.media
    from jsonb_to_recordset($1::jsonb) as p(id text,body text,posted_at text,media jsonb)
    on conflict (id) do update set body=excluded.body,media=excluded.media,missing_at=null`,
  [JSON.stringify(posts.map((p)=>({id:p.id,body:p.text,posted_at:p.postedAt,media:p.media})))]);
}
/** After a full check: marks stored posts X no longer returned, from `since` on. Returns how many were newly marked. */
export async function markMissing(liveIds:string[],since:string):Promise<number>{
  return (await queryRows("update public.social_x_posts set missing_at=now() where missing_at is null and posted_at>=$2::timestamptz and not (id = any($1::text[])) returning id",[liveIds,since])).length;
}
export async function markChecked():Promise<void>{await queryRows("update public.social_x_connection set checked_at=now()");}

/* Full-size files in parts */

/** Starts a full-size file, or returns the one already started. Null when the file itself is not known yet. */
export async function startFile(sha256:string,parts:number):Promise<{parts:number;verified:boolean}|null>{
  await queryRows("insert into public.social_media_files (sha256,part_count) select sha256,$2::int from public.social_media where sha256=$1 on conflict (sha256) do nothing",[sha256,parts]);
  return fileInfo(sha256);
}
export async function fileInfo(sha256:string):Promise<{parts:number;verified:boolean}|null>{
  const [row]=await queryRows<{part_count:number;verified:boolean}>("select part_count,verified_at is not null as verified from public.social_media_files where sha256=$1",[sha256]);
  return row?{parts:row.part_count,verified:row.verified}:null;
}
/** Stores one part, replacing an earlier try at the same part. Returns false once the file is verified. */
export async function savePart(sha256:string,position:number,data:Uint8Array):Promise<boolean>{
  const rows=await queryRows(`insert into public.social_media_parts (sha256,position,data) select sha256,$2::int,decode($3,'base64') from public.social_media_files
    where sha256=$1 and verified_at is null and $2::int<part_count on conflict (sha256,position) do update set data=excluded.data returning position`,[sha256,position,Buffer.from(data).toString("base64")]);
  return rows.length>0;
}
export async function readPart(sha256:string,position:number):Promise<Buffer|null>{
  const [row]=await queryRows<{data:string}>("select encode(data,'base64') as data from public.social_media_parts where sha256=$1 and position=$2",[sha256,position]);
  return row?Buffer.from(row.data,"base64"):null;
}
export async function markVerified(sha256:string):Promise<void>{await queryRows("update public.social_media_files set verified_at=now() where sha256=$1 and verified_at is null",[sha256]);}
/** Which of these files are stored in full size, in parts. */
export async function verifiedFiles(shas:string[]):Promise<Set<string>>{
  if(!shas.length)return new Set();
  return new Set((await queryRows<{sha256:string}>("select sha256 from public.social_media_files where verified_at is not null and sha256 = any($1::text[])",[shas])).map((r)=>r.sha256));
}

/** The stored address of one picture, by X's media key. */
export async function xPicture(key:string):Promise<string|null>{
  const [row]=await queryRows<{picture:string|null}>("select m->>'picture' as picture from public.social_x_posts p, jsonb_array_elements(p.media) m where p.media @> jsonb_build_array(jsonb_build_object('key',$1::text)) and m->>'key'=$1 limit 1",[key]);
  return row?.picture??null;
}
