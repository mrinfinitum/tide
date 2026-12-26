import "server-only";
import {queryRows} from "@/lib/db/server";

export type ScoutKind="name"|"feed";
export interface ScoutProposalWrite{kind:ScoutKind;key:string;label:string;details:unknown}

export async function loadScoutDismissals():Promise<{names:Set<string>;feeds:Set<string>}>{
  const rows=await queryRows<{kind:ScoutKind;key:string}>("select kind,key from public.scout_dismissals");
  return {names:new Set(rows.filter((r)=>r.kind==="name").map((r)=>r.key)),feeds:new Set(rows.filter((r)=>r.kind==="feed").map((r)=>r.key))};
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
