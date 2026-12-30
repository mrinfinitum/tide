import "server-only";
import {queryRows} from "@/lib/db/server";
import type {StoredDraft} from "@/lib/news/spotlight-draft";

export type DraftStatus="pending"|"approved"|"rejected"|"dropped";

export interface DraftWrite{runDate:string;storyKey:string;slug:string|null;title:string;draft:StoredDraft|null;status:"pending"|"dropped";reason:string|null;model:string;usage:unknown}

export interface DraftRow{id:string;runDate:string;storyKey:string;slug:string|null;title:string;draft:StoredDraft|null;status:DraftStatus;reason:string|null;model:string;createdAt:string;decidedAt:string|null}

type Row={id:string;run_date:string;story_key:string;slug:string|null;title:string;draft:StoredDraft|null;status:DraftStatus;reason:string|null;model:string;created_at:string;decided_at:string|null};
const COLUMNS="id,run_date::text as run_date,story_key,slug,title,draft,status,reason,model,created_at::text as created_at,decided_at::text as decided_at";
const toDraft=(r:Row):DraftRow=>({id:r.id,runDate:r.run_date,storyKey:r.story_key,slug:r.slug,title:r.title,draft:r.draft,status:r.status,reason:r.reason,model:r.model,createdAt:r.created_at,decidedAt:r.decided_at});

/** Stories drafted or turned away in the last `days` days, so the job does not research them again. */
export async function recentStoryKeys(days:number):Promise<Set<string>>{
  const rows=await queryRows<{story_key:string}>("select distinct story_key from public.spotlight_drafts where run_date >= current_date - $1::int",[days]);
  return new Set(rows.map((r)=>r.story_key));
}

/** How many stories a day's run has already stored: a second run the same day stops at the daily limit. */
export async function countDraftsOn(runDate:string):Promise<number>{
  const rows=await queryRows<{n:number}>("select count(*)::int as n from public.spotlight_drafts where run_date=$1::date",[runDate]);
  return rows[0]?.n??0;
}

/** Stores one draft or dropped story. A draft whose address is already taken is left out; returns whether it was stored. */
export async function insertDraft(write:DraftWrite):Promise<boolean>{
  const rows=await queryRows<{id:string}>(`insert into public.spotlight_drafts (run_date,story_key,slug,title,draft,status,reason,model,usage)
    values ($1::date,$2,$3,$4,$5::jsonb,$6,$7,$8,$9::jsonb) on conflict (slug) do nothing returning id`,
  [write.runDate,write.storyKey.slice(0,200),write.slug,write.title.slice(0,300),write.draft?JSON.stringify(write.draft):null,write.status,write.reason?.slice(0,400)??null,write.model.slice(0,80),JSON.stringify(write.usage??{})]);
  return rows.length>0;
}

/** The editor's queue and the last fortnight's decisions and dropped stories, newest first. */
export async function listDrafts():Promise<DraftRow[]>{
  const rows=await queryRows<Row>(`select ${COLUMNS} from public.spotlight_drafts
    where status='pending' or created_at >= now() - interval '14 days' order by created_at desc limit 100`);
  return rows.map(toDraft);
}

/** Approved drafts, newest decision first: what the site shows. */
export async function listApprovedDrafts(limit:number):Promise<StoredDraft[]>{
  const rows=await queryRows<{draft:StoredDraft}>("select draft from public.spotlight_drafts where status='approved' and draft is not null order by decided_at desc limit $1",[limit]);
  return rows.map((r)=>r.draft);
}

/** Approves or rejects a waiting draft, or puts a decided one back in the queue. The draft itself is never changed. */
export async function decideDraft(id:string,status:"approved"|"rejected"|"pending",reason:string|null):Promise<boolean>{
  const rows=await queryRows<{id:string}>(`update public.spotlight_drafts set status=$2,reason=$3,decided_at=case when $2='pending' then null else now() end
    where id=$1::uuid and status <> 'dropped' returning id`,[id,status,reason?.slice(0,400)??null]);
  return rows.length>0;
}
