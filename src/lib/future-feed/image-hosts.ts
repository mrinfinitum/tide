// Image servers the 2045 feed may show pictures from. Like the news images, they are fetched and resized by
// this site's own optimizer (/_next/image), so visitors' browsers never contact them, and next.config.ts
// builds remotePatterns from this list. Instagram is deliberately absent: its posts are embedded on request.
export const FEED_IMAGE_HOSTS:readonly {hostname:string;pathname:string;source:string}[]=[
  {hostname:"images-assets.nasa.gov",pathname:"/image/**",source:"NASA"},
  {hostname:"thumb.wikimedia.org",pathname:"/wikipedia/commons/thumb/**",source:"Wikimedia Commons"},
  {hostname:"upload.wikimedia.org",pathname:"/wikipedia/commons/thumb/**",source:"Wikimedia Commons"},
  {hostname:"files.mastodon.social",pathname:"/**",source:"Mastodon"},
];

/** The URL when the feed may show it, otherwise null. */
export function displayableFeedImage(url:string|null|undefined):string|null{
  if(!url)return null;
  try{
    const parsed=new URL(url);
    if(parsed.protocol!=="https:"||parsed.port||parsed.search)return null;
    return FEED_IMAGE_HOSTS.some((host)=>host.hostname===parsed.hostname&&parsed.pathname.startsWith(host.pathname.replace(/\*\*$/,"")))?url:null;
  }catch{return null;}
}
