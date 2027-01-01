import {z} from "zod";
import {failure,readBody,refuseUnlessAgent,reply} from "@/lib/social/api";
import {PLATFORMS} from "@/lib/social/content";
import {approvalOf,insertPublication,versionsById} from "@/lib/social/store";

export const dynamic="force-dynamic";

const body=z.object({versionId:z.uuid(),contentHash:z.string().regex(/^[0-9a-f]{64}$/),platform:z.enum(PLATFORMS),url:z.url({protocol:/^https$/}).max(500).optional()}).strict();

/** Records that an approved version was posted by hand on one platform. Refused unless that exact hash is approved for it. */
export async function POST(request:Request){
  const refused=refuseUnlessAgent(request);
  if(refused)return refused;
  const read=await readBody(request);
  if(!read.ok)return read.response;
  const parsed=body.safeParse(read.body);
  if(!parsed.success)return failure(422,"Send {versionId, contentHash, platform, url?}.");
  const {versionId,contentHash,platform,url}=parsed.data;
  const [version]=await versionsById([versionId]);
  if(!version||version.contentHash!==contentHash)return failure(404,"No version with that id and hash.");
  if(!version.content.platforms.includes(platform))return failure(409,`This version was not approved for ${platform}.`);
  const {approved}=await approvalOf(version);
  if(!approved)return failure(409,"This version is not approved now. Don't post it.");
  await insertPublication({versionId,contentHash,platform,url:url??null});
  return reply({recorded:true},201);
}
