import {z} from "zod";
import {failure,readBody,refuseUnlessAgent,reply} from "@/lib/social/api";
import {PLATFORMS} from "@/lib/social/content";
import {postedFromVersion,reportedTime} from "@/lib/social/posted";
import {approvalOf,insertPublication,recordAppPost,versionsById} from "@/lib/social/store";

export const dynamic="force-dynamic";

const body=z.object({versionId:z.uuid(),contentHash:z.string().regex(/^[0-9a-f]{64}$/),platform:z.enum(PLATFORMS),url:z.url({protocol:/^https$/}).max(500).optional(),postedAt:z.iso.datetime({offset:true}).optional()}).strict();

/**
 * Records that an approved version was posted by hand on one platform. Refused unless that exact hash is approved for
 * it. Send the post's link so it also shows in the Posted overview, and postedAt, the time it went live (an X link carries
 * its own). Sending the same link again with postedAt corrects the time.
 */
export async function POST(request:Request){
  const refused=refuseUnlessAgent(request);
  if(refused)return refused;
  const read=await readBody(request);
  if(!read.ok)return read.response;
  const parsed=body.safeParse(read.body);
  if(!parsed.success)return failure(422,"Send {versionId, contentHash, platform, url?, postedAt?}. postedAt needs a time zone.");
  const {versionId,contentHash,platform,url,postedAt}=parsed.data;
  const [version]=await versionsById([versionId]);
  if(!version||version.contentHash!==contentHash)return failure(404,"No version with that id and hash.");
  if(!version.content.platforms.includes(platform))return failure(409,`This version was not approved for ${platform}.`);
  const {approved,bundle}=await approvalOf(version);
  if(!approved||!bundle)return failure(409,"This version is not approved now. Don't post it.");
  const time=reportedTime({platform,url,postedAt,versionCreatedAt:version.createdAt});
  if(!time.ok)return failure(422,time.problem);
  await insertPublication({versionId,contentHash,platform,url:url??null});
  // With a link, the post also shows in the Posted overview. The publication is already recorded, so a failure here
  // is reported, not raised.
  let posted=false;
  if(url){
    try{await recordAppPost({...postedFromVersion(version.content,bundle.label,platform,time.at??new Date().toISOString()),url,versionId},time.at!==null);posted=true;}
    catch(error){console.error("social: could not add the post to the Posted overview",error);}
  }
  return reply({recorded:true,posted},201);
}
