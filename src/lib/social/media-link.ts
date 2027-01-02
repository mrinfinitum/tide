import {createHmac,timingSafeEqual} from "node:crypto";

// A link to one stored picture that works without signing in, for a short time. Instagram only publishes a picture it
// can fetch from a public address, so "Post now" hands Meta one of these. The signature covers the file and the expiry,
// so a link can't be changed to open another file or to last longer.

export const MEDIA_LINK_MINUTES=60;
const sign=(secret:string,sha256:string,expires:string)=>createHmac("sha256",secret.trim()).update(`frontier-drift-media-link-v1\n${sha256}\n${expires}`).digest("hex");

export function signedMediaPath(secret:string,sha256:string,now=new Date()):string{
  const expires=String(Math.floor(now.getTime()/1000)+MEDIA_LINK_MINUTES*60);
  return `/api/social/media/${sha256}?expires=${expires}&signature=${sign(secret,sha256,expires)}`;
}

export function mediaLinkValid(secret:string|undefined,sha256:string,params:URLSearchParams,now=new Date()):boolean{
  const expires=params.get("expires")??"",signature=params.get("signature")??"";
  if(!secret?.trim()||!/^\d{10}$/.test(expires)||!/^[0-9a-f]{64}$/.test(signature))return false;
  const left=Number(expires)-now.getTime()/1000;
  if(left<=0||left>MEDIA_LINK_MINUTES*60)return false;
  return timingSafeEqual(Buffer.from(sign(secret,sha256,expires),"hex"),Buffer.from(signature,"hex"));
}
