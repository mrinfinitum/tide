import {IMMUTABLE,SHORT,jsonResponse,notFoundJson,parseRecordFile} from "@/lib/frontier/api";
import {versionPath} from "@/lib/frontier/presentation";
import {getRecord,releasesContaining,versionsOf} from "@/lib/frontier/records";
import {absoluteUrl} from "@/lib/frontier/site";

export async function GET(_request:Request,{params}:{params:Promise<{file:string}>}){
  const parsed=parseRecordFile((await params).file);
  if(!parsed)return notFoundJson("Use /api/v1/records/REC-YYYY-NNNN.json or REC-YYYY-NNNN.vN.json");
  const item=getRecord(parsed.id,parsed.version);
  if(!item)return notFoundJson(`No record ${parsed.id}${parsed.version?` version ${parsed.version}`:""}`);
  const {record,digests}=item;
  return jsonResponse({
    record,
    digests,
    links:{
      html:absoluteUrl(versionPath(record.id,record.revisions.version)),
      raw:absoluteUrl(`/${digests.path}`),
      versions:versionsOf(record.id).map((entry)=>absoluteUrl(`/api/v1/records/${record.id}.v${entry.record.revisions.version}.json`)),
      releases:releasesContaining(record.id).map((release)=>absoluteUrl(`/api/v1/releases/${release.quarter}.json`)),
    },
  },parsed.version?IMMUTABLE:SHORT);
}
