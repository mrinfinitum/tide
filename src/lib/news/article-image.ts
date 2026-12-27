// Pictures and descriptions read from a publisher's own article page, for stories whose feed carried none. The
// page's Open Graph image (og:image, the picture the publisher chose for link previews) is taken as the story's
// picture, and its og:description (the publisher's own short description for link previews) as its summary;
// nothing is generated, rewritten or substituted. Provider-neutral and pure: fetching lives in src/lib/data/providers/article-images.ts.
import {NOT_A_PICTURE} from "./feeds";

/** Hosts whose links are not the article itself (aggregators and redirectors), so their pages are never read. */
const NOT_AN_ARTICLE=/(^|\.)(news\.google\.com|google\.com|news\.ycombinator\.com|t\.co|bit\.ly|lnkd\.in)$/i;

/** Smallest width accepted when the page states one: smaller images are icons or thumbnails. */
export const MIN_ARTICLE_IMAGE_WIDTH=400;

/** The URL when it is a public web page this site may read: http(s) on the default port, a named host (no IP
 *  literals, localhost or internal names) and not an aggregator. Otherwise null. */
export function readableArticleUrl(raw:string):URL|null{
  let url:URL;
  try{url=new URL(raw);}catch{return null;}
  if(url.protocol!=="https:"&&url.protocol!=="http:")return null;
  if(url.port||url.username||url.password)return null;
  const host=url.hostname.toLowerCase();
  if(!host.includes(".")||host.endsWith(".")||/^[\d.]+$/.test(host)||host.startsWith("[")||/(^|\.)(localhost|local|internal|lan|home|corp|test|invalid|example)$/.test(host))return null;
  if(NOT_AN_ARTICLE.test(host))return null;
  return url;
}

const decode=(value:string)=>value.replace(/&amp;|&#0*38;|&#x0*26;/gi,"&").replace(/&quot;|&#0*34;/gi,"\"").replace(/&#0*39;|&apos;/gi,"'").trim();

/** Each <meta> tag's property (or name) and content, in page order. Only the document head is read. */
function metaTags(html:string):{key:string;content:string}[]{
  const head=html.split(/<\/head>/i)[0]??html;
  const tags:{key:string;content:string}[]=[];
  for(const match of head.matchAll(/<meta\b[^>]*>/gi)){
    const tag=match[0];
    const key=/\b(?:property|name)\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1]?.toLowerCase();
    const content=/\bcontent\s*=\s*"([^"]*)"/i.exec(tag)?.[1]??/\bcontent\s*=\s*'([^']*)'/i.exec(tag)?.[1];
    if(key&&content!==undefined)tags.push({key,content:decode(content)});
  }
  return tags;
}

/** The picture the page offers for link previews: og:image (its secure_url when given), else twitter:image.
 *  Relative URLs are resolved against the page. Only https images are returned; tracking pixels, avatars,
 *  icons and images narrower than MIN_ARTICLE_IMAGE_WIDTH (when the page states a width) are refused. */
export function articleImageFromHtml(html:string,pageUrl:string):string|null{
  const tags=metaTags(html);
  const first=(key:string)=>tags.find((tag)=>tag.key===key)?.content||null;
  const width=Number(first("og:image:width"));
  const og=first("og:image:secure_url")??first("og:image")??first("og:image:url");
  const raw=og??first("twitter:image")??first("twitter:image:src");
  if(!raw)return null;
  if(og&&Number.isFinite(width)&&width>0&&width<MIN_ARTICLE_IMAGE_WIDTH)return null;
  let url:URL;
  try{url=new URL(raw,pageUrl);}catch{return null;}
  if(url.protocol!=="https:"||url.port||NOT_A_PICTURE.test(url.href)||/(^|[/_-])(logo|favicon|placeholder|default[-_]?(image|og|share)?)([./_-]|$)/i.test(url.pathname))return null;
  return url.href;
}

/** Longest description kept, in characters; a longer one is cut at a word and ends with an ellipsis. */
export const MAX_ARTICLE_DESCRIPTION=320;
/** Shorter descriptions are a tagline or a dateline, not a description of the story. */
const MIN_ARTICLE_DESCRIPTION=40;

const NAMED_ENTITIES:Record<string,string>={amp:"&",lt:"<",gt:">",quot:"\"",apos:"'",nbsp:" ",hellip:"…",mdash:"—",ndash:"–",rsquo:"’",lsquo:"‘",rdquo:"”",ldquo:"“"};
const decodeAll=(value:string)=>value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,(match,code:string)=>{
  if(code[0]==="#"){
    const point=code[1]==="x"||code[1]==="X"?parseInt(code.slice(2),16):parseInt(code.slice(1),10);
    return Number.isFinite(point)&&point>0&&point<=0x10ffff?String.fromCodePoint(point):match;
  }
  return NAMED_ENTITIES[code.toLowerCase()]??match;
});

/** The publisher's own description of the page for link previews: og:description, else twitter:description, else
 *  the description meta tag. Tags and entities are removed and white space collapsed; descriptions under 40
 *  characters are refused, and long ones are cut at a word. The text is the publisher's, never rewritten. */
export function articleDescriptionFromHtml(html:string):string|null{
  const tags=metaTags(html);
  const first=(key:string)=>tags.find((tag)=>tag.key===key)?.content.trim()||null;
  const raw=first("og:description")??first("twitter:description")??first("description");
  if(!raw)return null;
  const text=decodeAll(raw).replace(/<\/?[a-z][^>]*>/gi," ").replace(/\s+/g," ").replace(/\s+([,.;:!?’”])/g,"$1").trim();
  if(text.length<MIN_ARTICLE_DESCRIPTION)return null;
  if(text.length<=MAX_ARTICLE_DESCRIPTION)return text;
  const cut=text.slice(0,MAX_ARTICLE_DESCRIPTION);
  const atWord=cut.slice(0,Math.max(cut.lastIndexOf(" "),MIN_ARTICLE_DESCRIPTION)).replace(/[\s,;:.–—-]+$/,"");
  return `${atWord}…`;
}

/** The article's description, or null when it is the same as the site's front-page description (a site-wide
 *  default tagline says nothing about the story). */
export function storySpecificDescription(articleDescription:string|null,frontPageDescription:string|null):string|null{
  if(!articleDescription)return null;
  const squash=(value:string)=>value.toLowerCase().replace(/[^a-z0-9]+/g,"");
  if(frontPageDescription&&squash(articleDescription)===squash(frontPageDescription))return null;
  return articleDescription;
}

/** The site's front-page address for a story URL: used to spot a site-wide default share image. */
export const frontPageOf=(url:URL)=>`${url.protocol}//${url.hostname}/`;

/** The article picture, or null when it is the same as the site's front-page picture (a site-wide default
 *  banner says nothing about the story). */
export function storySpecificImage(articleImage:string|null,frontPageImage:string|null):string|null{
  if(!articleImage)return null;
  if(frontPageImage&&sameImage(articleImage,frontPageImage))return null;
  return articleImage;
}

/** Two image URLs name the same picture when host and path match; resize queries are ignored. */
function sameImage(a:string,b:string){
  try{const x=new URL(a),y=new URL(b);return x.hostname===y.hostname&&x.pathname===y.pathname;}catch{return a===b;}
}
