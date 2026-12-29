import {buildSearchIndex} from "@/lib/frontier/site-search-index";

// The header search box's index: built from code at build time (no database reads) and served as one static file.
export const dynamic="force-static";

export function GET(){
  return Response.json({items:buildSearchIndex()},{headers:{"Cache-Control":"public, max-age=3600, s-maxage=86400"}});
}
