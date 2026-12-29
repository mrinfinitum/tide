import {allowedNewsImage} from "@/lib/news/image-hosts";
import {ACCEPTED_LABEL,rasterImageType} from "@/lib/news/image-type";

// Serves one publisher's news picture from this site, so visitors' browsers never contact the publisher. Only images on
// the allow-list (src/lib/news/image-hosts.ts) are fetched: any other host or path is refused before a request is made.
// Redirects are not followed, the size is capped, and only bytes that are a raster image (checked by signature, not by
// the publisher's label) are passed on. The image optimizer
// (/_next/image) resizes what this returns, and both layers cache it.

const MAX_BYTES=10*1024*1024;
const USER_AGENT="TIDE AI threat research dashboard";

const refuse=(status:number,message:string)=>new Response(message,{status,headers:{"content-type":"text/plain; charset=utf-8","cache-control":"public, max-age=300"}});

export async function GET(request:Request){
  const src=allowedNewsImage(new URL(request.url).searchParams.get("src"));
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
  return new Response(body,{headers:{
    "content-type":detected,
    "cache-control":"public, max-age=86400, s-maxage=604800",
    "x-content-type-options":"nosniff",
    "content-security-policy":"default-src 'none'",
  }});
}
