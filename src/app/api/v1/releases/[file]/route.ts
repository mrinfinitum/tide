import {IMMUTABLE,SHORT,jsonResponse,notFoundJson,parseReleaseFile} from "@/lib/frontier/api";
import {getRelease,latestPointer,latestRecords} from "@/lib/frontier/records";
import {absoluteUrl} from "@/lib/frontier/site";

export async function GET(_request:Request,{params}:{params:Promise<{file:string}>}){
  const parsed=parseReleaseFile((await params).file);
  if(!parsed)return notFoundJson("Use /api/v1/releases/latest.json or /api/v1/releases/YYYY-QN.json");
  if("latest" in parsed){
    const latest=latestPointer();
    // Before the first freeze there is no release to point to; say so rather than invent one.
    return jsonResponse(latest?{...latest,manifest_url:absoluteUrl(`/api/v1/releases/${latest.latest_release}.json`)}
      :{latest_release:null,note:"No quarter has been frozen yet. Individual record versions are citable now.",unreleased_record_count:latestRecords().length,records_index:absoluteUrl("/records")},SHORT);
  }
  const release=getRelease(parsed.quarter);
  if(!release)return notFoundJson(`No frozen release ${parsed.quarter}`);
  return jsonResponse({...release,files:release.files.map((file)=>({...file,url:absoluteUrl(`/${file.path}`)}))},IMMUTABLE);
}
