import sharp from "sharp";
import {allowedNewsImage,newsImageWidth} from "@/lib/news/image-hosts";
import {ACCEPTED_LABEL,rasterImageType} from "@/lib/news/image-type";

// Serves one publisher's news picture from this site, so visitors' browsers never contact the publisher. Only images on
// the allow-list (src/lib/news/image-hosts.ts) are fetched: any other host or path is refused before a request is made.
// Redirects are not followed, the size is capped, and only bytes that are a raster image (checked by signature, not by
// the publisher's label) are passed on. With `w` (one of NEWS_IMAGE_WIDTHS) the picture is resized here to that width and
// sent as WebP: Vercel's own optimizer (/_next/image) is switched off (see next.config.ts), and publishers' originals run to
// several megabytes. Without `w`, or if resizing fails, the picture is sent as stored. The CDN keeps each width for a week.

const MAX_BYTES=10*1024*1024;
// Refuse to decode pictures larger than this many pixels (about 7000 x 7000), so a crafted file cannot exhaust memory.
const MAX_PIXELS=50_000_000;
const USER_AGENT="TIDE AI threat research dashboard";

const refuse=(status:number,message:string)=>new Response(message,{status,headers:{"content-type":"text/plain; charset=utf-8","cache-control":"public, max-age=300"}});

export async function GET(request:Request){
  const params=new URL(request.url).searchParams;
  const src=allowedNewsImage(params.get("src"));
  const width=newsImageWidth(params.get("w"));
  if(!src)return refuse(400,"Not an allowed news image");
  let upstream:Response;
  try{
    upstream=await fetch(src,{redirect:"error",headers:{accept:"image/avif,image/webp,image/jpeg,image/png,image/gif","user-agent":USER_AGENT},signal:AbortSignal.timeout(10_000),cache:"no-store"});
  }catch{return refuse(502,"The publisher's image could not be fetched");}
  if(!upstream.ok||!upstream.body)return refuse(502,`The publisher answered ${upstream.status}`);
  const type=(upstream.headers.get("content-type")??"").split(";")[0].trim().toLowerCase();
  if(!ACCEPTED_LABEL.test(type))return refuse(502,"The publisher did not send a raster image");
  const declared=Number(upstream.headers.get("content-length"));
  if(Number.isFinite(declared)&&declared>MAX_BYTES)return refuse(502,"The image is too large");

  const reader=upstream.body.getReader();
  const chunks:Uint8Array[]=[];
  let total=0;
  for(;;){
    const {done,value}=await reader.read();
    if(done)break;
    total+=value.byteLength;
    if(total>MAX_BYTES){await reader.cancel();return refuse(502,"The image is too large");}
    chunks.push(value);
  }
  const body=new Uint8Array(total);
  let offset=0;
  for(const chunk of chunks){body.set(chunk,offset);offset+=chunk.byteLength;}
  const detected=rasterImageType(body);
  if(!detected)return refuse(502,"The publisher did not send a raster image");
  // GIFs may be animated, so they pass through; everything else is resized when a width was asked for.
  if(width&&detected!=="image/gif"){
    try{
      const resized=await sharp(body,{limitInputPixels:MAX_PIXELS,failOn:"none"}).rotate().resize({width,withoutEnlargement:true}).webp({quality:72}).toBuffer();
      return picture(new Uint8Array(resized),"image/webp");
    }catch{/* an image sharp cannot read: send it as stored */}
  }
  return picture(body,detected);
}

function picture(body:Uint8Array,type:string){
  return new Response(body as BodyInit,{headers:{
    "content-type":type,
    "cache-control":"public, max-age=86400, s-maxage=604800",
    "x-content-type-options":"nosniff",
    "content-security-policy":"default-src 'none'",
  }});
}
