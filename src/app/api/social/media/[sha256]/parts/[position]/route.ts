import {SHA256,failure,refuseUnlessAgent,reply} from "@/lib/social/api";
import {MAX_PREVIEW_BYTES} from "@/lib/social/media-preview";
import {savePart,startFile} from "@/lib/social/x-store";

export const dynamic="force-dynamic";

/**
 * Stores one part of a full-size file, in practice a reel, so the app can post it to X. Upload the file's preview with
 * POST /api/social/media first. Then send the file in order, cut into parts of at most 3 MB, the raw bytes as the body:
 *   PUT /api/social/media/<sha256>/parts/<0, 1, 2…>?of=<number of parts>
 * and finish with POST /api/social/media/<sha256>/parts. scripts/social-upload-video.ts does all of this.
 */
export async function PUT(request:Request,ctx:RouteContext<"/api/social/media/[sha256]/parts/[position]">){
  const refused=refuseUnlessAgent(request);
  if(refused)return refused;
  const {sha256,position}=await ctx.params,of=new URL(request.url).searchParams.get("of")??"";
  if(!SHA256.test(sha256))return failure(404,"Unknown file.");
  if(!/^\d{1,3}$/.test(position)||!/^[1-9]\d{0,2}$/.test(of)||Number(of)>200||Number(position)>=Number(of))return failure(422,"Number the parts from 0, with ?of= the number of parts, at most 200.");
  if(Number(request.headers.get("content-length")??"0")>MAX_PREVIEW_BYTES)return failure(413,`A part is at most ${MAX_PREVIEW_BYTES} bytes.`);
  const body=new Uint8Array(await request.arrayBuffer().catch(()=>new ArrayBuffer(0)));
  if(!body.length||body.length>MAX_PREVIEW_BYTES)return failure(422,`A part is 1 to ${MAX_PREVIEW_BYTES} bytes.`);
  const file=await startFile(sha256,Number(of));
  if(!file)return failure(404,"Upload the file's preview with POST /api/social/media first.");
  if(file.verified)return reply({stored:true,verified:true});
  if(file.parts!==Number(of))return failure(409,`This file was started as ${file.parts} parts.`);
  return await savePart(sha256,Number(position),body)?reply({stored:true,verified:false},201):failure(409,"This file is already complete.");
}
