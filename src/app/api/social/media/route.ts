import {z} from "zod";
import {MEDIA_TYPES} from "@/lib/social/content";
import {failure,readBody,refuseUnlessAgent,reply} from "@/lib/social/api";
import {MAX_MEDIA_BYTES,r2Config,storageKey,uploadUrl} from "@/lib/social/r2";
import {mediaBySha} from "@/lib/social/store";

export const dynamic="force-dynamic";

const body=z.object({sha256:z.string().regex(/^[0-9a-f]{64}$/),mime:z.enum(MEDIA_TYPES),bytes:z.number().int().positive().max(MAX_MEDIA_BYTES)}).strict();

/**
 * Step 1 of adding a file: send its SHA-256, type and size. Returns a signed upload URL (PUT the file there with the
 * given headers within 15 minutes), or the stored file if it is already there.
 */
export async function POST(request:Request){
  const refused=refuseUnlessAgent(request);
  if(refused)return refused;
  const config=r2Config();
  if(!config)return failure(503,"Media storage is not configured (R2_* variables).");
  const read=await readBody(request);
  if(!read.ok)return read.response;
  const parsed=body.safeParse(read.body);
  if(!parsed.success)return failure(422,parsed.error.issues.map((i)=>`${i.path.join(".")}: ${i.message}`).join("; "));
  const {sha256,mime}=parsed.data;
  const stored=(await mediaBySha([sha256])).get(sha256);
  if(stored)return reply({stored:true,media:stored});
  const key=storageKey(sha256,mime);
  return reply({stored:false,upload:uploadUrl(config,key,mime),verify:`/api/social/media/${sha256}/verify`});
}
