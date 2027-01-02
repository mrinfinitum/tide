import "server-only";
import {failure,reply} from "@/lib/account/http";
import {isSocialAgent,socialApiEnabled} from "./config";
import type {Content} from "./content";
import {mediaBySha,type PostBundle,type StoredVersion} from "./store";
import {currentDecision,withdrawalOf} from "./status";

// Shared handling for /api/social: bearer-token auth for the social-media session, JSON bodies, no caching.
export {failure,reply};

/** A reply to send instead of handling the request, or null when the caller is the social-media session. */
export function refuseUnlessAgent(request:Request):Response|null{
  if(!socialApiEnabled())return failure(503,"The social review API is switched off (SOCIAL_API_TOKEN or DATABASE_URL is not set).");
  if(!isSocialAgent(request))return failure(401,"Send Authorization: Bearer <SOCIAL_API_TOKEN>.");
  return null;
}

export async function readBody(request:Request,maxBytes=64*1024):Promise<{ok:true;body:unknown}|{ok:false;response:Response}>{
  if(!request.headers.get("content-type")?.toLowerCase().includes("application/json"))return {ok:false,response:failure(415,"Send JSON.")};
  const text=await request.text().catch(()=>"");
  if(new TextEncoder().encode(text).length>maxBytes)return {ok:false,response:failure(413,"The request is too large.")};
  try{return {ok:true,body:text?JSON.parse(text):{}};}
  catch{return {ok:false,response:failure(400,"The request is not valid JSON.")};}
}

export const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const SHA256=/^[0-9a-f]{64}$/;

/**
 * Every media file in the content must already be uploaded, and the draft must state the stored type, size and
 * duration, so the hash and the review page describe the same file.
 */
export async function mediaProblems(content:Content):Promise<string[]>{
  const stored=await mediaBySha(content.media.map((m)=>m.sha256));
  return content.media.flatMap((m,i)=>{
    const s=stored.get(m.sha256);
    if(!s)return [`media.${i}: ${m.sha256} is not uploaded yet. POST it (or its preview) to /api/social/media.`];
    if(s.mime!==m.mime||s.width!==m.width||s.height!==m.height||(s.durationMs??null)!==(m.durationMs??null))
      return [`media.${i}: the stored file is ${s.mime} ${s.width}×${s.height}${s.durationMs?` ${s.durationMs} ms`:""}. Use those values.`];
    return [];
  });
}

export const versionJson=(v:StoredVersion)=>({id:v.id,number:v.number,contentHash:v.contentHash,createdAt:v.createdAt,note:v.note,flags:v.flags,content:v.content});

export function bundleJson(b:PostBundle,full=false){
  const decision=currentDecision(b.latest,b.decisions);
  return {
    id:b.id,label:b.label,createdAt:b.createdAt,state:b.state,
    latest:full?versionJson(b.latest):{id:b.latest.id,number:b.latest.number,contentHash:b.latest.contentHash,plannedAt:b.latest.content.plannedAt,platforms:b.latest.content.platforms},
    decision:decision&&{decision:decision.decision,changeRequest:decision.changeRequest,decidedAt:decision.decidedAt,decidedBy:decision.decidedBy},
    withdrawal:withdrawalOf(b.latest,b.withdrawals),
    ...(full?{versions:b.versions.map(versionJson),decisions:b.decisions,publications:b.publications,withdrawals:b.withdrawals,sentVersionIds:[...b.sentVersionIds]}:{}),
  };
}
