import {failure,refuseUnlessAgent,reply} from "@/lib/social/api";
import {metaToken} from "@/lib/social/config";
import {metaOverview} from "@/lib/social/meta";

export const dynamic="force-dynamic";
export const maxDuration=30;

/** What Meta reports for the Facebook Page and Instagram account. Read only. */
export async function GET(request:Request){
  const refused=refuseUnlessAgent(request);
  if(refused)return refused;
  const token=metaToken();
  if(!token)return failure(503,"META_PUBLISH_TOKEN is not set.");
  return reply(await metaOverview(token));
}
