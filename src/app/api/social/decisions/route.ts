import {failure,refuseUnlessAgent,reply} from "@/lib/social/api";
import {decisionsSince} from "@/lib/social/store";

export const dynamic="force-dynamic";

/**
 * The owner's decisions since a time (?since=ISO time, default the last 7 days), oldest first. stillCurrent is false
 * when a later decision or a newer version has replaced it. Before posting, check GET /api/social/approvals/<hash>.
 */
export async function GET(request:Request){
  const refused=refuseUnlessAgent(request);
  if(refused)return refused;
  const value=new URL(request.url).searchParams.get("since");
  const since=value?new Date(value):new Date(Date.now()-7*24*3600_000);
  if(Number.isNaN(since.getTime()))return failure(422,"since must be an ISO time.");
  return reply({since:since.toISOString(),decisions:await decisionsSince(since)});
}
