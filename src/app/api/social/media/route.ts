import {MEDIA_TYPES,type MediaType} from "@/lib/social/content";
import {failure,refuseUnlessAgent,reply} from "@/lib/social/api";
import {MAX_PREVIEW_BYTES,checkUpload,type Declared} from "@/lib/social/media-preview";
import {saveMedia} from "@/lib/social/store";

export const dynamic="force-dynamic";

const UPLOAD_TYPES=new Set<string>([...MEDIA_TYPES,"application/octet-stream"]);

/**
 * Adds a media file. The body is the raw file (Content-Type image/jpeg, image/png or video/mp4), at most 3 MB.
 *   POST /api/social/media?sha256=<SHA-256 of the file that will be posted>
 * Send the file itself when it fits (every still does): the server reads its real type and size. For a larger file,
 * in practice a reel, send a light preview clip or one frame instead, and describe the full file:
 *   &mime=video/mp4&bytes=<full size>&width=1080&height=1920&durationMs=<full length>
 * Use the returned values in the draft's media entry. A stored file is never replaced.
 */
export async function POST(request:Request){
  const refused=refuseUnlessAgent(request);
  if(refused)return refused;
  const type=request.headers.get("content-type")?.split(";")[0].trim().toLowerCase()??"";
  if(!UPLOAD_TYPES.has(type))return failure(415,"Send the raw file as image/jpeg, image/png or video/mp4.");
  const length=Number(request.headers.get("content-length")??"0");
  if(length>MAX_PREVIEW_BYTES)return failure(413,`The upload is over ${MAX_PREVIEW_BYTES} bytes. Send a smaller preview copy.`);
  const params=new URL(request.url).searchParams;
  const declared=readDeclared(params);
  if(typeof declared==="string")return failure(422,declared);
  const body=new Uint8Array(await request.arrayBuffer().catch(()=>new ArrayBuffer(0)));
  const checked=checkUpload(params.get("sha256")??"",body,declared);
  if(!checked.ok)return failure(422,checked.error);
  const {media,created}=await saveMedia(checked.record,body);
  return reply({stored:true,created,media},created?201:200);
}

function readDeclared(params:URLSearchParams):Declared|string{
  const out:Declared={};
  const mime=params.get("mime");
  if(mime!==null){
    if(!(MEDIA_TYPES as readonly string[]).includes(mime))return "mime must be image/jpeg, image/png or video/mp4.";
    out.mime=mime as MediaType;
  }
  for(const key of ["bytes","width","height","durationMs"] as const){
    const raw=params.get(key);
    if(raw===null)continue;
    if(!/^[1-9]\d{0,11}$/.test(raw))return `${key} must be a positive whole number.`;
    out[key]=Number(raw);
  }
  return out;
}
