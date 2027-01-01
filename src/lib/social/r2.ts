import "server-only";
import type {MediaType} from "./content";
import {presignUrl} from "./sigv4";

// The private Cloudflare R2 bucket that holds draft images and videos. Nothing in it is public: uploads and views use
// signed URLs that expire in minutes. Files are stored under their own SHA-256, so a stored file never changes.

const UPLOAD_SECONDS=15*60;
const VIEW_SECONDS=10*60;
/** Largest file accepted: reels are about 7 MB, and the check downloads the whole file to hash it. */
export const MAX_MEDIA_BYTES=100*1024*1024;

const EXTENSIONS:Record<MediaType,string>={"image/jpeg":"jpg","image/png":"png","video/mp4":"mp4"};

interface R2Config{accountId:string;accessKeyId:string;secretAccessKey:string;bucket:string}
export function r2Config():R2Config|null{
  const {R2_ACCOUNT_ID:accountId,R2_ACCESS_KEY_ID:accessKeyId,R2_SECRET_ACCESS_KEY:secretAccessKey,R2_BUCKET:bucket}=process.env;
  return accountId&&accessKeyId&&secretAccessKey&&bucket?{accountId,accessKeyId,secretAccessKey,bucket}:null;
}

export const storageKey=(sha256:string,mime:MediaType)=>`social/${sha256}.${EXTENSIONS[mime]}`;

function signed(config:R2Config,method:"GET"|"PUT",key:string,expiresSeconds:number,extraHeaders?:Record<string,string>):string{
  return presignUrl({method,url:`https://${config.accountId}.r2.cloudflarestorage.com/${config.bucket}/${key}`,
    accessKeyId:config.accessKeyId,secretAccessKey:config.secretAccessKey,region:"auto",expiresSeconds,now:new Date(),headers:extraHeaders});
}

/** A URL the social-media session PUTs the file to, with exactly this Content-Type header. */
export function uploadUrl(config:R2Config,key:string,mime:MediaType):{url:string;headers:Record<string,string>;expiresSeconds:number}{
  return {url:signed(config,"PUT",key,UPLOAD_SECONDS,{"Content-Type":mime}),headers:{"Content-Type":mime},expiresSeconds:UPLOAD_SECONDS};
}

export const viewUrl=(config:R2Config,key:string)=>signed(config,"GET",key,VIEW_SECONDS);

/** Downloads a stored file to check it. Null when it isn't there or is larger than MAX_MEDIA_BYTES. */
export async function readObject(config:R2Config,key:string):Promise<Uint8Array|null>{
  const response=await fetch(signed(config,"GET",key,120),{cache:"no-store",signal:AbortSignal.timeout(50_000)});
  if(response.status===404)return null;
  if(!response.ok)throw new Error(`R2 answered ${response.status}`);
  const length=Number(response.headers.get("content-length")??"0");
  if(length>MAX_MEDIA_BYTES)return null;
  const bytes=new Uint8Array(await response.arrayBuffer());
  return bytes.length>MAX_MEDIA_BYTES?null:bytes;
}
