// Recognises a raster image from its first bytes, so the image route can pass on a real picture even when the
// publisher labels it generically (Google's blog storage sends .webp files as application/octet-stream), and refuse
// anything that only claims to be an image.

const starts=(bytes:Uint8Array,signature:readonly number[],at=0)=>signature.every((byte,i)=>bytes[at+i]===byte);
const ascii=(text:string)=>[...text].map((char)=>char.charCodeAt(0));

/** The image's MIME type from its signature: JPEG, PNG, GIF, WebP or AVIF; null for anything else. */
export function rasterImageType(bytes:Uint8Array):string|null{
  if(starts(bytes,[0xff,0xd8,0xff]))return "image/jpeg";
  if(starts(bytes,[0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]))return "image/png";
  if(starts(bytes,ascii("GIF87a"))||starts(bytes,ascii("GIF89a")))return "image/gif";
  if(starts(bytes,ascii("RIFF"))&&starts(bytes,ascii("WEBP"),8))return "image/webp";
  if(starts(bytes,ascii("ftyp"),4)&&(starts(bytes,ascii("avif"),8)||starts(bytes,ascii("avis"),8)))return "image/avif";
  return null;
}

/** Content types a publisher may label a picture with: an image type, or a generic binary label checked by signature. */
export const ACCEPTED_LABEL=/^(image\/(jpeg|png|webp|gif|avif)|application\/octet-stream|binary\/octet-stream|)$/;
