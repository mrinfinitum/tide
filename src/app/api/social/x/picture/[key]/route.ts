import sharp from "sharp";
import {currentAdmin} from "@/lib/account/admin";
import {failure} from "@/lib/social/api";
import {isSocialAgent} from "@/lib/social/config";
import {X_PICTURE} from "@/lib/social/x-live";
import {xPicture} from "@/lib/social/x-store";

export const dynamic="force-dynamic";

const WIDTH=144,MAX_BYTES=10*1024*1024,MAX_PIXELS=50_000_000;

/** A small copy of a stored post's picture, or a video's still, from X's picture server. For the owner or the social-media session. */
export async function GET(request:Request,ctx:RouteContext<"/api/social/x/picture/[key]">){
  if(!isSocialAgent(request)&&!(await currentAdmin().catch(()=>null)))return failure(404,"Unknown picture.");
  const {key}=await ctx.params;
  const src=/^[0-9]{1,3}_[0-9]{1,19}$/.test(key)?await xPicture(key).catch(()=>null):null;
  if(!src||!X_PICTURE.test(src))return failure(404,"Unknown picture.");
  try{
    const upstream=await fetch(src,{redirect:"error",cache:"no-store",signal:AbortSignal.timeout(10_000)});
    if(!upstream.ok||!upstream.headers.get("content-type")?.startsWith("image/")||Number(upstream.headers.get("content-length"))>MAX_BYTES){
      await upstream.body?.cancel();
      return failure(502,"X did not send the picture.");
    }
    const small=await sharp(await upstream.arrayBuffer(),{limitInputPixels:MAX_PIXELS}).rotate().resize({width:WIDTH,withoutEnlargement:true}).webp({quality:75}).toBuffer();
    return new Response(new Uint8Array(small),{headers:{"Content-Type":"image/webp","Cache-Control":"private, max-age=604800","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; sandbox"}});
  }catch{
    return failure(502,"The picture could not be read.");
  }
}
