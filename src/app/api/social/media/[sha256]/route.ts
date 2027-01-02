import {currentAdmin} from "@/lib/account/admin";
import {SHA256,failure} from "@/lib/social/api";
import {isSocialAgent} from "@/lib/social/config";
import {mediaLinkValid} from "@/lib/social/media-link";
import {mediaPreview} from "@/lib/social/store";

export const dynamic="force-dynamic";

/**
 * Shows a stored file (or its preview) to the signed-in owner or the social-media session, and to no one else, except
 * through a signed link that "Post now" made for Meta within the last hour (src/lib/social/media-link.ts).
 * Supports byte ranges, which Safari needs to play video.
 */
export async function GET(request:Request,ctx:RouteContext<"/api/social/media/[sha256]">){
  const {sha256}=await ctx.params;
  if(!SHA256.test(sha256))return failure(404,"Unknown file.");
  if(!mediaLinkValid(process.env.SOCIAL_API_TOKEN,sha256,new URL(request.url).searchParams)&&!isSocialAgent(request)&&!(await currentAdmin().catch(()=>null)))return failure(404,"Unknown file.");
  const stored=await mediaPreview(sha256);
  if(!stored)return failure(404,"Unknown file.");
  const total=stored.bytes.length;
  const headers:Record<string,string>={
    "Content-Type":stored.mime,"Accept-Ranges":"bytes","Cache-Control":"private, max-age=86400",
    "X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; sandbox","Referrer-Policy":"no-referrer",
  };
  const range=/^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range")?.trim()??"");
  if(range&&(range[1]||range[2])){
    let start=range[1]?Number(range[1]):Math.max(0,total-Number(range[2]));
    let end=range[1]&&range[2]?Number(range[2]):total-1;
    end=Math.min(end,total-1);
    if(!range[1])start=Math.max(0,start);
    if(start>end||start>=total)return new Response(null,{status:416,headers:{...headers,"Content-Range":`bytes */${total}`}});
    return new Response(new Uint8Array(stored.bytes.subarray(start,end+1)),{status:206,headers:{...headers,"Content-Range":`bytes ${start}-${end}/${total}`,"Content-Length":String(end-start+1)}});
  }
  return new Response(new Uint8Array(stored.bytes),{status:200,headers:{...headers,"Content-Length":String(total)}});
}
