// One place that turns a page's title, description and path into its search and sharing tags. Next merges
// metadata shallowly, so a page that sets no openGraph inherits the layout's: that gave every page the same
// share title. Every indexable page builds its metadata here instead, so canonical, og:url, og:title and the
// description always describe that page.
import type {Metadata} from "next";
import {SITE_NAME,absoluteUrl} from "./site";

/** Google shows about this many characters of a description and of a title. */
export const DESCRIPTION_MAX=160;
export const TITLE_MAX=60;
const SUFFIX=` · ${SITE_NAME}`;

/**
 * The site's share card (src/app/opengraph-image.tsx). A page that sets its own openGraph no longer inherits the
 * file-based image, so every page names it explicitly.
 */
export const SHARE_IMAGE={url:"/opengraph-image",width:1200,height:630,alt:"Frontier Drift: a public index of technology risk drift, 2026 to 2045",type:"image/png"};

/** Shortens text to at most `max` characters on a word boundary, ending with "…" when cut. */
export function clampText(text:string,max:number):string{
  const clean=text.replace(/\s+/g," ").trim();
  if(clean.length<=max)return clean;
  const cut=clean.slice(0,max-1);
  const space=cut.lastIndexOf(" ");
  return `${(space>max*0.6?cut.slice(0,space):cut).replace(/[\s,;:.–—-]+$/,"")}…`;
}

export interface PageMetaInput{
  /** The page's own title; the layout adds " · Frontier Drift". */
  title:string;
  description:string;
  /** Path of the canonical URL, starting with "/". */
  path:string;
  /** "article" for records and other dated single items. */
  type?:"website"|"article";
  /** Machine-readable alternates, e.g. {"application/json": "/api/v1/…"}. */
  types?:Record<string,string>;
  /** Keeps the page out of search results while still letting crawlers follow its links. */
  noindex?:boolean;
  publishedTime?:string;
  modifiedTime?:string;
}

export function pageMetadata({title,description,path,type="website",types,noindex,publishedTime,modifiedTime}:PageMetaInput):Metadata{
  const shortTitle=clampText(title,TITLE_MAX-SUFFIX.length);
  const shareTitle=clampText(title,90);
  const summary=clampText(description,DESCRIPTION_MAX);
  return {
    title:shortTitle,
    description:summary,
    alternates:{canonical:path,...(types?{types}:{})},
    openGraph:{
      title:shareTitle,description:summary,url:absoluteUrl(path),siteName:SITE_NAME,locale:"en_US",type,images:[SHARE_IMAGE],
      ...(type==="article"?{publishedTime,modifiedTime}:{}),
    },
    twitter:{card:"summary_large_image",title:shareTitle,description:summary,images:[SHARE_IMAGE.url]},
    ...(noindex?{robots:{index:false,follow:true}}:{}),
  };
}

/** Metadata for retired or personal pages that stay routable but must never be indexed. */
export function unlistedMetadata(title:string):Metadata{
  return {title,robots:{index:false,follow:true}};
}
