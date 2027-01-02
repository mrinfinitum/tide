// Pictures on the Live on Meta page. Meta gives an address on its own picture servers, which changes and runs out, so
// the page never points a browser at it: /api/social/meta/picture fetches it and sends a small copy.

const HOSTS=/(^|\.)(cdninstagram\.com|fbcdn\.net)$/;
/** Twice the width the page shows, for sharp screens. */
export const META_PICTURE_WIDTH=144;

/** The address when it is an https one on Meta's picture servers, else null. */
export function allowedMetaPicture(value:string|null|undefined):URL|null{
  if(!value||value.length>4000||!URL.canParse(value))return null;
  const url=new URL(value);
  return url.protocol==="https:"&&!url.port&&!url.username&&!url.password&&HOSTS.test(url.hostname)?url:null;
}

/** Where the page loads a picture from, or null when there is none it may show. */
export const metaPictureSrc=(value:string|null)=>allowedMetaPicture(value)?`/api/social/meta/picture?src=${encodeURIComponent(value!)}`:null;
