import {createHash} from "node:crypto";
import {z} from "zod";
import {MEDIA_TYPES} from "@/lib/social/content";
import {SHA256,failure,readBody,refuseUnlessAgent,reply} from "@/lib/social/api";
import {probeMedia} from "@/lib/social/media-probe";
import {r2Config,readObject,storageKey} from "@/lib/social/r2";
import {saveMedia} from "@/lib/social/store";

export const dynamic="force-dynamic";
export const maxDuration=60;

const body=z.object({mime:z.enum(MEDIA_TYPES)}).strict();

/**
 * Step 2, after the upload: the server downloads the file, checks its SHA-256 matches its name, reads its real type,
 * width, height and duration, and records it. Use the returned values in the draft's media entry.
 */
export async function POST(request:Request,ctx:RouteContext<"/api/social/media/[sha256]/verify">){
  const refused=refuseUnlessAgent(request);
  if(refused)return refused;
  const {sha256}=await ctx.params;
  if(!SHA256.test(sha256))return failure(404,"Unknown file.");
  const config=r2Config();
  if(!config)return failure(503,"Media storage is not configured (R2_* variables).");
  const read=await readBody(request);
  if(!read.ok)return read.response;
  const parsed=body.safeParse(read.body);
  if(!parsed.success)return failure(422,"Send {\"mime\": \"image/jpeg\" | \"image/png\" | \"video/mp4\"}.");
  const key=storageKey(sha256,parsed.data.mime);
  const bytes=await readObject(config,key);
  if(!bytes)return failure(404,"No upload found under that hash and type, or it is over 100 MB.");
  const actual=createHash("sha256").update(bytes).digest("hex");
  if(actual!==sha256)return failure(422,`The uploaded file's SHA-256 is ${actual}, not ${sha256}. Upload the right file.`);
  const probe=probeMedia(bytes);
  if(!probe)return failure(422,"The file is not a readable JPEG, PNG or MP4.");
  if(probe.mime!==parsed.data.mime)return failure(422,`The file is ${probe.mime}, not ${parsed.data.mime}.`);
  if(probe.mime==="video/mp4"&&!probe.durationMs)return failure(422,"The video's duration could not be read.");
  const media=await saveMedia({sha256,mime:probe.mime,bytes:bytes.length,width:probe.width,height:probe.height,durationMs:probe.durationMs,storageKey:key});
  return reply({stored:true,media});
}
