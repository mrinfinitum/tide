import "server-only";
import {randomUUID} from "node:crypto";
import {databaseDateString,databaseTimestampString,queryRows} from "@/lib/db/server";
import {ISSUE_MAX_AGE_DAYS} from "./issue";

// Every query for weekly issues and their deliveries. Three rules live in the SQL itself: only a draft can be edited,
// an approval names the exact content it approves, and a subscriber gets one delivery row per issue, ever.

export type IssueStatus="draft"|"approved"|"sent";
export interface StoredIssue{id:string;weekEnd:string;status:IssueStatus;subject:string;intro:string;content:string;contentHash:string;approvedHash:string|null;approvedAt:string|null;sentAt:string|null;delivered:number;problems:number}
interface IssueRow{id:string;week_end:string|Date;status:IssueStatus;subject:string;intro:string;content:string;content_hash:string;approved_hash:string|null;approved_at:string|Date|null;sent_at:string|Date|null;delivered:string|number;problems:string|number}

const SELECT=`select i.id::text as id,i.week_end::text as week_end,i.status,i.subject,i.intro,i.content,i.content_hash,i.approved_hash,i.approved_at,i.sent_at,
  (select count(*) from public.newsletter_deliveries d where d.issue_id=i.id and d.status='sent') as delivered,
  (select count(*) from public.newsletter_deliveries d where d.issue_id=i.id and d.status<>'sent') as problems
  from public.newsletter_issues i`;
const toIssue=(r:IssueRow):StoredIssue=>({id:r.id,weekEnd:databaseDateString(r.week_end),status:r.status,subject:r.subject,intro:r.intro,content:r.content,contentHash:r.content_hash,
  approvedHash:r.approved_hash,approvedAt:r.approved_at?databaseTimestampString(r.approved_at):null,sentAt:r.sent_at?databaseTimestampString(r.sent_at):null,delivered:Number(r.delivered),problems:Number(r.problems)});

/** True for the error Postgres gives before migration 202701020033 has been applied. */
export const tablesMissing=(error:unknown)=>(error as {code?:string})?.code==="42P01"||/newsletter_(issues|deliveries)" does not exist/.test(String((error as Error)?.message));

export async function listIssues(limit=10):Promise<StoredIssue[]>{
  return (await queryRows<IssueRow>(`${SELECT} order by i.week_end desc limit $1`,[limit])).map(toIssue);
}

/** Stores the week's draft. False if that week already has an issue, which is left as it is. */
export async function insertDraft(d:{weekEnd:string;subject:string;content:string;hash:string}):Promise<boolean>{
  return (await queryRows(`insert into public.newsletter_issues (id,week_end,subject,content,content_hash) values ($1::uuid,$2::date,$3,$4,$5)
    on conflict (week_end) do nothing returning 1`,[randomUUID(),d.weekEnd,d.subject,d.content,d.hash])).length>0;
}

/** Saves edits to a draft, only if it is still the version the owner was looking at. */
export async function updateDraft(d:{id:string;shownHash:string;subject:string;intro:string;content:string;hash:string}):Promise<boolean>{
  return (await queryRows(`update public.newsletter_issues set subject=$3,intro=$4,content=$5,content_hash=$6,updated_at=now()
    where id=$1::uuid and status='draft' and content_hash=$2 returning 1`,[d.id,d.shownHash,d.subject,d.intro,d.content,d.hash])).length>0;
}

export async function approveIssue(d:{id:string;hash:string;accountId:string}):Promise<boolean>{
  return (await queryRows(`update public.newsletter_issues set status='approved',approved_at=now(),approved_by=$3::uuid,approved_hash=$2
    where id=$1::uuid and status='draft' and content_hash=$2 returning 1`,[d.id,d.hash,d.accountId])).length>0;
}

/** Takes an approval back. Only before the first email has gone out. */
export async function unapproveIssue(id:string):Promise<boolean>{
  return (await queryRows(`update public.newsletter_issues i set status='draft',approved_at=null,approved_by=null,approved_hash=null
    where i.id=$1::uuid and i.status='approved' and not exists (select 1 from public.newsletter_deliveries d where d.issue_id=i.id) returning 1`,[id])).length>0;
}

/** The oldest approved issue that is still recent enough to send. */
export async function nextApproved(today:string):Promise<StoredIssue|null>{
  const [row]=await queryRows<IssueRow>(`${SELECT} where i.status='approved' and i.week_end >= $1::date - $2::int order by i.week_end limit 1`,[today,ISSUE_MAX_AGE_DAYS]);
  return row?toIssue(row):null;
}

/** Deliveries started since midnight UTC, when Resend's daily allowance resets. */
export async function deliveriesToday():Promise<number>{
  const [row]=await queryRows<{n:string|number}>("select count(*) as n from public.newsletter_deliveries where attempted_at >= date_trunc('day',now() at time zone 'utc') at time zone 'utc'");
  return Number(row?.n??0);
}

/**
 * Claims the next confirmed subscriber who has no delivery row for this issue, by writing that row. The row comes
 * before the email, and the primary key allows one each, so an interrupted or overlapping run cannot send twice.
 */
export async function claimRecipient(issueId:string):Promise<{id:string;emailSealed:string}|null>{
  const [row]=await queryRows<{id:string;email_sealed:string}>(`with next as (
      select s.id,s.email_sealed from public.newsletter_subscribers s
      where s.status='confirmed' and s.email_sealed is not null
        and not exists (select 1 from public.newsletter_deliveries d where d.issue_id=$1::uuid and d.subscriber_id=s.id)
      order by s.confirmed_at,s.id limit 1
    ), claimed as (
      insert into public.newsletter_deliveries (issue_id,subscriber_id,status) select $1::uuid,id,'sending' from next
      on conflict (issue_id,subscriber_id) do nothing returning subscriber_id
    ) select next.id::text as id,next.email_sealed from next join claimed on claimed.subscriber_id=next.id`,[issueId]);
  return row?{id:row.id,emailSealed:row.email_sealed}:null;
}

export async function finishDelivery(issueId:string,subscriberId:string,status:"sent"|"failed"|"unknown",error:string|null):Promise<void>{
  await queryRows("update public.newsletter_deliveries set status=$3,error=$4 where issue_id=$1::uuid and subscriber_id=$2::uuid",[issueId,subscriberId,status,error?.slice(0,200)??null]);
}

/** Gives a claim back, for a message the provider clearly refused before sending, so a later run can try again. */
export async function releaseClaim(issueId:string,subscriberId:string):Promise<void>{
  await queryRows("delete from public.newsletter_deliveries where issue_id=$1::uuid and subscriber_id=$2::uuid and status='sending'",[issueId,subscriberId]);
}

/** Marks the issue sent once every confirmed subscriber has a delivery row, and there was at least one. */
export async function closeIssueIfDone(issueId:string):Promise<boolean>{
  return (await queryRows(`update public.newsletter_issues i set status='sent',sent_at=now()
    where i.id=$1::uuid and i.status='approved' and exists (select 1 from public.newsletter_deliveries d where d.issue_id=i.id)
      and not exists (select 1 from public.newsletter_subscribers s where s.status='confirmed'
        and not exists (select 1 from public.newsletter_deliveries d where d.issue_id=i.id and d.subscriber_id=s.id)) returning 1`,[issueId])).length>0;
}

export async function confirmedSubscribers():Promise<number>{
  const [row]=await queryRows<{n:string|number}>("select count(*) as n from public.newsletter_subscribers where status='confirmed'");
  return Number(row?.n??0);
}
