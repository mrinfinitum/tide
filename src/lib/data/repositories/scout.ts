import "server-only";
import {queryRows} from "@/lib/db/server";
import type {SignalCandidate} from "@/lib/frontier/forecast-scout";

export type ScoutKind="name"|"feed"|"signal";
export interface ScoutProposalWrite{kind:ScoutKind;key:string;label:string;details:unknown}

export async function loadScoutDismissals():Promise<{names:Set<string>;feeds:Set<string>;signals:Set<string>}>{
  // Approved forecast suggestions are left out of new runs too: they are already in the queue.
  const rows=await queryRows<{kind:ScoutKind;key:string}>("select kind,key from public.scout_dismissals union all select kind,key from public.scout_approvals");
  const of=(kind:ScoutKind)=>new Set(rows.filter((r)=>r.kind===kind).map((r)=>r.key));
  return {names:of("name"),feeds:of("feed"),signals:of("signal")};
}

/** Adds today's proposals; a proposal already stored for this day is left as it was. */
export async function insertScoutProposals(runDate:string,windowStart:string,windowEnd:string,proposals:readonly ScoutProposalWrite[]):Promise<number>{
  if(!proposals.length)return 0;
  const values:unknown[]=[runDate,windowStart,windowEnd];
  const tuples=proposals.map((p)=>{
    const at=values.length;
    values.push(p.kind,p.key,p.label,JSON.stringify(p.details));
    return `($1::date,$${at+1},$${at+2},$${at+3},$${at+4}::jsonb,$2,$3)`;
  });
  const rows=await queryRows<{id:string}>(`insert into public.scout_proposals (run_date,kind,key,label,details,window_start,window_end)
    values ${tuples.join(",")} on conflict (run_date,kind,key) do nothing returning id`,values);
  return rows.length;
}

export interface SignalSuggestion{key:string;label:string;runDate:string;details:SignalCandidate}
export interface SignalApproval{key:string;label:string;url:string;topic:string;approvedAt:string}

/**
 * Forecast suggestions still waiting for a decision: from the last 14 days of scout runs, newest first, leaving out
 * any dismissed or approved. A story proposed on several days appears once, with its latest run date.
 */
export async function listSignalSuggestions():Promise<SignalSuggestion[]>{
  const rows=await queryRows<{key:string;label:string;run_date:string;details:SignalCandidate}>(`select distinct on (p.key) p.key,p.label,p.run_date::text as run_date,p.details
    from public.scout_proposals p
    where p.kind='signal' and p.run_date >= current_date - 14
      and not exists (select 1 from public.scout_dismissals d where d.kind='signal' and d.key=p.key)
      and not exists (select 1 from public.scout_approvals a where a.kind='signal' and a.key=p.key)
    order by p.key,p.run_date desc`);
  return rows.map((r)=>({key:r.key,label:r.label,runDate:r.run_date,details:r.details}))
    .sort((a,b)=>b.runDate.localeCompare(a.runDate)||b.details.publishedAt.localeCompare(a.details.publishedAt));
}

export async function listSignalApprovals():Promise<SignalApproval[]>{
  const rows=await queryRows<{key:string;label:string;url:string;topic:string;approved_at:string}>(
    "select key,label,url,topic,approved_at::text as approved_at from public.scout_approvals where kind='signal' order by approved_at desc limit 100");
  return rows.map((r)=>({key:r.key,label:r.label,url:r.url,topic:r.topic,approvedAt:r.approved_at}));
}

/** Approves a stored suggestion (looked up by key, so only what the scout proposed can be approved). */
export async function approveSignal(key:string):Promise<boolean>{
  const rows=await queryRows<{key:string}>(`insert into public.scout_approvals (kind,key,label,url,topic)
    select 'signal',p.key,p.label,p.details->>'url',p.details->>'topic' from public.scout_proposals p
    where p.kind='signal' and p.key=$1 order by p.run_date desc limit 1
    on conflict (kind,key) do nothing returning key`,[key]);
  return rows.length>0;
}

export async function dismissSignal(key:string,label:string,reason:string):Promise<void>{
  await queryRows(`insert into public.scout_dismissals (kind,key,label,reason) values ('signal',$1,$2,$3)
    on conflict (kind,key) do update set reason=excluded.reason,dismissed_at=now()`,[key,label.slice(0,300),reason.slice(0,200)||"Not a forecast signal"]);
}

/** Returns an approved suggestion to the queue. */
export async function unapproveSignal(key:string):Promise<void>{
  await queryRows("delete from public.scout_approvals where kind='signal' and key=$1",[key]);
}
