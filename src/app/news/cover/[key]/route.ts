import {coverSvg} from "@/lib/news/cover";

// A drawn cover for a story without a publisher image. The key fully determines the drawing, so responses
// never change and are cached for a year.
export async function GET(_request:Request,{params}:{params:Promise<{key:string}>}){
  const key=(await params).key.replace(/\.svg$/,"");
  const svg=coverSvg(key);
  if(!svg)return new Response("Not found",{status:404});
  return new Response(svg,{headers:{"content-type":"image/svg+xml; charset=utf-8","cache-control":"public, max-age=31536000, immutable","content-security-policy":"default-src 'none'; style-src 'unsafe-inline'","x-content-type-options":"nosniff"}});
}
