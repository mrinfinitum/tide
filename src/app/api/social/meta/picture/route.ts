import sharp from "sharp";
import {currentAdmin} from "@/lib/account/admin";
import {failure} from "@/lib/social/api";
import {isSocialAgent} from "@/lib/social/config";
import {META_PICTURE_WIDTH,allowedMetaPicture} from "@/lib/social/meta-picture";

export const dynamic="force-dynamic";

const MAX_BYTES=10*1024*1024,MAX_PIXELS=50_000_000;

/** A small copy of one picture from Meta's own picture servers, for the signed-in owner or the social-media session. */
export async function GET(request:Request){
  if(!isSocialAgent(request)&&!(await currentAdmin().catch(()=>null)))return failure(404,"Unknown picture.");
  const src=allowedMetaPicture(new URL(request.url).searchParams.get("src"));
  if(!src)return failure(400,"Not a picture on Meta's servers.");
  try{
    const upstream=await fetch(src,{redirect:"error",cache:"no-store",headers:{accept:"image/webp,image/jpeg,image/png"},signal:AbortSignal.timeout(10_000)});
    if(!upstream.ok||!upstream.headers.get("content-type")?.startsWith("image/")||Number(upstream.headers.get("content-length"))>MAX_BYTES){
      await upstream.body?.cancel();
      return failure(502,"Meta did not send the picture.");
    }
    const small=await sharp(await upstream.arrayBuffer(),{limitInputPixels:MAX_PIXELS}).rotate().resize({width:META_PICTURE_WIDTH,withoutEnlargement:true}).webp({quality:75}).toBuffer();
    return new Response(new Uint8Array(small),{headers:{"Content-Type":"image/webp","Cache-Control":"private, max-age=86400","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; sandbox"}});
  }catch{
    return failure(502,"The picture could not be read.");
  }
}
