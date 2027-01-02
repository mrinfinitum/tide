import sharp from "sharp";
import {currentAdmin} from "@/lib/account/admin";
import {SHA256,failure} from "@/lib/social/api";
import {isSocialAgent} from "@/lib/social/config";
import {mediaLinkValid} from "@/lib/social/media-link";
import {THUMB_WIDTH,byteRange} from "@/lib/social/media-range";
import {mediaBySha,mediaPreview,mediaPreviewPart} from "@/lib/social/store";

export const dynamic="force-dynamic";

/**
 * Shows a stored file (or its preview) to the signed-in owner or the social-media session, and to no one else, except
 * through a signed link that "Post now" made for Meta within the last hour (src/lib/social/media-link.ts).
 * Supports byte ranges, which Safari needs to play video. With ?w=480 a picture is sent as a small WebP copy, for
 * thumbnails. A file never changes under its SHA-256, so the browser may keep it.
 */
export async function GET(request:Request,ctx:RouteContext<"/api/social/media/[sha256]">){
  const {sha256}=await ctx.params;
  if(!SHA256.test(sha256))return failure(404,"Unknown file.");
  const params=new URL(request.url).searchParams;
  if(!mediaLinkValid(process.env.SOCIAL_API_TOKEN,sha256,params)&&!isSocialAgent(request)&&!(await currentAdmin().catch(()=>null)))return failure(404,"Unknown file.");
  const headers:Record<string,string>={
    "Accept-Ranges":"bytes","Cache-Control":"private, max-age=31536000, immutable",
    "X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; sandbox","Referrer-Policy":"no-referrer",
  };
  const asked=request.headers.get("range");
  if(asked&&!params.has("w")){
    const info=(await mediaBySha([sha256])).get(sha256);
    if(!info)return failure(404,"Unknown file.");
    const {mime,bytes:total}=info.preview,range=byteRange(asked,total,mime==="video/mp4");
    if(range==="unsatisfiable")return new Response(null,{status:416,headers:{...headers,"Cache-Control":"no-store","Content-Range":`bytes */${total}`}});
    const part=range&&await mediaPreviewPart(sha256,range.start,range.end);
    if(range&&part)return new Response(new Uint8Array(part),{status:206,headers:{...headers,"Content-Type":mime,"Content-Range":`bytes ${range.start}-${range.end}/${total}`,"Content-Length":String(part.length)}});
  }
  const stored=await mediaPreview(sha256);
  if(!stored)return failure(404,"Unknown file.");
  if(params.get("w")===String(THUMB_WIDTH)&&stored.mime!=="video/mp4"){
    const small=await sharp(stored.bytes).rotate().resize({width:THUMB_WIDTH,withoutEnlargement:true}).webp({quality:75}).toBuffer().catch(()=>null);
    if(small)return new Response(new Uint8Array(small),{headers:{...headers,"Content-Type":"image/webp","Content-Length":String(small.length)}});
  }
  return new Response(new Uint8Array(stored.bytes),{status:200,headers:{...headers,"Content-Type":stored.mime,"Content-Length":String(stored.bytes.length)}});
}
