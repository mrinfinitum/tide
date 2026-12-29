import {XMLParser} from "fast-xml-parser";
import {z} from "zod";

// Provider-neutral feed parsing. Every parsed item keeps the source's own publication time;
// items without a valid link or date are dropped rather than guessed.

export interface ParsedFeedItem {
  title:string;
  url:string;
  publishedAt:string;
  summary:string;
  /** Original publisher, when the feed is a curated briefing that links to other outlets. */
  publisher?:string;
  /** The image the publisher attached to the story in its own feed (https only). Never looked up elsewhere. */
  image?:string;
  /** The story's full HTML from the feed (content:encoded, or Atom content), only when asked for with withContent. */
  content?:string;
}

const MAX_SUMMARY=600;

export function plainText(value:unknown):string{
  if(typeof value!=="string")return "";
  return value
    .replace(/<script[\s\S]*?<\/script>/gi,"")
    .replace(/<style[\s\S]*?<\/style>/gi,"")
    .replace(/<[^>]+>/g," ")
    .replace(/&nbsp;/g," ")
    .replace(/&quot;/g,'"')
    .replace(/&#39;|&apos;|&#8217;|&rsquo;/g,"'")
    .replace(/&#8220;|&#8221;|&ldquo;|&rdquo;/g,'"')
    .replace(/&#8211;|&ndash;/g,"–")
    .replace(/&#8212;|&mdash;/g,"—")
    .replace(/&lt;/g,"<")
    .replace(/&gt;/g,">")
    .replace(/&amp;/g,"&")
    .replace(/\s+/g," ")
    .trim();
}

function truncate(value:string){
  return value.length>MAX_SUMMARY?`${value.slice(0,MAX_SUMMARY-1).trimEnd()}…`:value;
}

function textOf(value:unknown):string{
  if(typeof value==="string")return value;
  if(value&&typeof value==="object"&&"#text" in value)return String((value as Record<string,unknown>)["#text"]);
  return "";
}

function validUrl(value:string){
  try{const url=new URL(value);return url.protocol==="https:"||url.protocol==="http:"?url.toString():null;}catch{return null;}
}

function validDate(value:string){
  const date=new Date(value);
  return Number.isFinite(date.getTime())?date.toISOString():null;
}

function asArray(value:unknown):unknown[]{
  if(value===undefined||value===null)return[];
  return Array.isArray(value)?value:[value];
}

const parser=new XMLParser({ignoreAttributes:false,attributeNamePrefix:"@_",trimValues:true});

// Feed images: media:content / media:thumbnail / an image enclosure first, then the first real <img> in
// the story's own HTML. Tracking pixels, avatars and spacers are skipped; only https URLs are kept.
// d41d8cd9… is the MD5 of an empty file: feeds that use it are pointing at a placeholder, not a picture.
export const NOT_A_PICTURE=/pixel|tracking|feedburner|spacer|1x1|gravatar|avatar|emoji|\/icons?\/|d41d8cd98f00b204e9800998ecf8427e|\bd_fallback\b/i;
const IMAGE_FILE=/\.(jpe?g|png|webp|avif|gif)(\?|$)/i;

function httpsImage(value:unknown):string|null{
  if(typeof value!=="string")return null;
  const url=validUrl(value.trim().replace(/&amp;|&#0*38;|&#x0*26;/gi,"&"));
  if(!url||!url.startsWith("https://")||NOT_A_PICTURE.test(url))return null;
  // BBC feeds list only a 240px thumbnail; the same photo is published at 976px on the same path.
  // PYMNTS and Digital Trends link a copy shrunk to about 450px through WordPress's resizer; without the resize the
  // same address gives the full picture.
  return url.replace(/^(https:\/\/ichef\.bbci\.co\.uk\/ace\/standard)\/240\//,"$1/976/")
    .replace(/^(https:\/\/www\.pymnts\.com\/wp-content\/uploads\/[^?#]+)\?w=\d+$/,"$1")
    .replace(/^(https:\/\/i0\.wp\.com\/cdn\.dtmg\.xyz\/[^?#]+)\?resize=\d+%2C\d+&ssl=1$/,"$1?ssl=1");
}

function mediaImage(record:Record<string,unknown>):string|null{
  const group=record["media:group"] as Record<string,unknown>|undefined;
  const candidates:{url:string;width:number}[]=[];
  for(const node of [...asArray(record["media:content"]),...asArray(group?.["media:content"])]){
    if(!node||typeof node!=="object")continue;
    const media=node as Record<string,unknown>;
    const medium=media["@_medium"], type=String(media["@_type"]??"");
    const url=httpsImage(media["@_url"]);
    if(!url)continue;
    if(medium==="image"||type.startsWith("image/")||(!medium&&!type&&IMAGE_FILE.test(url)))candidates.push({url,width:Number(media["@_width"])||0});
  }
  for(const node of [...asArray(record["media:thumbnail"]),...asArray(group?.["media:thumbnail"])]){
    const url=node&&typeof node==="object"?httpsImage((node as Record<string,unknown>)["@_url"]):null;
    if(url)candidates.push({url,width:Number((node as Record<string,unknown>)["@_width"])||0});
  }
  for(const node of [...asArray(record.enclosure),...asArray(record.link)]){
    if(!node||typeof node!=="object")continue;
    const link=node as Record<string,unknown>;
    if(!String(link["@_type"]??"").startsWith("image/"))continue;
    const url=httpsImage(link["@_url"]??link["@_href"]);
    if(url)candidates.push({url,width:Number(link["@_width"])||0});
  }
  // The widest offered, since feeds often list a thumbnail beside the full image.
  return candidates.sort((a,b)=>b.width-a.width)[0]?.url??null;
}

function htmlImage(...htmls:unknown[]):string|null{
  for(const html of htmls){
    const text=textOf(html);
    for(const match of text.matchAll(/<img\b[^>]*>/gi)){
      const tag=match[0];
      if(/\b(width|height)=["']?1["'\s>]/i.test(tag))continue;
      const url=httpsImage(/\ssrc=["']([^"']+)["']/i.exec(tag)?.[1]);
      if(url)return url;
    }
  }
  return null;
}

const feedImage=(record:Record<string,unknown>)=>mediaImage(record)??htmlImage(record["content:encoded"],record.content,record.description,record.summary);

function atomLink(value:unknown):string{
  for(const link of asArray(value)){
    if(typeof link==="string")return link;
    if(link&&typeof link==="object"){
      const record=link as Record<string,unknown>;
      const rel=record["@_rel"];
      if((rel===undefined||rel==="alternate")&&typeof record["@_href"]==="string")return record["@_href"];
    }
  }
  return "";
}

/** A feed's text from its bytes, decoded with the charset its Content-Type or XML declaration names (EIA's feeds
 *  are ISO-8859-1). Latin-1 is decoded as windows-1252, its superset, as browsers do; anything else is UTF-8. */
export function decodeFeed(bytes:ArrayBuffer,contentType:string|null):string{
  const head=new TextDecoder("latin1").decode(bytes.slice(0,200));
  const named=(/charset=([\w-]+)/i.exec(contentType??"")?.[1]??/<\?xml[^>]*encoding=["']([\w-]+)["']/i.exec(head)?.[1]??"utf-8").toLowerCase();
  return new TextDecoder(/^(?:iso-8859-1|latin-?1|us-ascii|windows-1252)$/.test(named)?"windows-1252":"utf-8").decode(bytes);
}

export function parseXmlFeed(xml:string,options:{withContent?:boolean}={}):ParsedFeedItem[]{
  let raw:unknown;
  try{raw=parser.parse(xml);}catch{return[];}
  if(!raw||typeof raw!=="object")return[];
  const root=raw as Record<string,unknown>;
  const items:ParsedFeedItem[]=[];

  const rss=root.rss as Record<string,unknown>|undefined;
  const channel=rss?.channel as Record<string,unknown>|undefined;
  const rdf=root["rdf:RDF"] as Record<string,unknown>|undefined;
  for(const entry of [...asArray(channel?.item),...asArray(rdf?.item)]){
    if(!entry||typeof entry!=="object")continue;
    const record=entry as Record<string,unknown>;
    const url=validUrl(textOf(record.link));
    const publishedAt=validDate(textOf(record.pubDate)||textOf(record["dc:date"]));
    const title=plainText(textOf(record.title));
    if(!url||!publishedAt||!title)continue;
    const image=feedImage(record);
    const content=options.withContent?textOf(record["content:encoded"]):"";
    items.push({title,url,publishedAt,summary:truncate(plainText(textOf(record.description))),...(image?{image}:{}),...(content?{content}:{})});
  }

  const feed=root.feed as Record<string,unknown>|undefined;
  for(const entry of asArray(feed?.entry)){
    if(!entry||typeof entry!=="object")continue;
    const record=entry as Record<string,unknown>;
    const url=validUrl(atomLink(record.link));
    const publishedAt=validDate(textOf(record.published)||textOf(record.updated));
    const title=plainText(textOf(record.title));
    if(!url||!publishedAt||!title)continue;
    const image=feedImage(record);
    const content=options.withContent?textOf(record.content):"";
    items.push({title,url,publishedAt,summary:truncate(plainText(textOf(record.summary)||textOf(record.content))),...(image?{image}:{}),...(content?{content}:{})});
  }
  return items;
}

const gdeltSchema=z.object({articles:z.array(z.object({url:z.string(),title:z.string(),seendate:z.string(),domain:z.string().optional(),language:z.string().optional(),socialimage:z.string().optional()}).passthrough()).optional()});

// GDELT seendate format: 20261222T143000Z
function gdeltDate(value:string){
  const match=/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/.exec(value);
  if(!match)return null;
  return validDate(`${match[1]}-${match[2]}-${match[3]}T${match[4]}:${match[5]}:${match[6]}Z`);
}

export function parseGdeltArticles(json:unknown):ParsedFeedItem[]{
  const parsed=gdeltSchema.safeParse(json);
  if(!parsed.success)return[];
  return (parsed.data.articles??[]).flatMap((article)=>{
    const url=validUrl(article.url);
    const publishedAt=gdeltDate(article.seendate);
    const title=plainText(article.title);
    if(!url||!publishedAt||!title)return[];
    const image=httpsImage(article.socialimage);
    return[{title,url,publishedAt,summary:article.domain?`Reported by ${article.domain}`:"",...(image?{image}:{})}];
  });
}

const MONTHS=["january","february","march","april","may","june","july","august","september","october","november","december"];

// "December 23, 2026" -> midnight UTC on that date. The briefing gives no time of day, so the
// earliest moment of the stated date is used rather than an invented time.
function longDate(value:string){
  const match=/^([A-Za-z]+)\.? (\d{1,2}), (\d{4})$/.exec(value.trim());
  if(!match)return null;
  const month=MONTHS.findIndex((name)=>name.startsWith(match[1].toLowerCase())&&match[1].length>=3);
  if(month<0)return null;
  const date=new Date(Date.UTC(Number(match[3]),month,Number(match[2])));
  return date.getUTCDate()===Number(match[2])?date.toISOString():null;
}

// Template text the Armageddon Clock briefing writes when it has no summary of its own.
const BRIEFING_BOILERPLATE=[/^Recent reporting selected from the live/i,/ reports on .+ and its implications for AI safety/i];

/**
 * Parses the Armageddon Clock "Control Briefing" page (armageddonclock.ai/articles). Only dated
 * story cards are kept: undated cards are links to standing searches, not stories. Each item keeps
 * the original publisher and links to the original article, not to the briefing.
 */
export function parseArmageddonBriefing(html:string):ParsedFeedItem[]{
  const cards=html.match(/<article class="article-card[^"]*">[\s\S]*?<\/article>/g)??[];
  return cards.flatMap((card)=>{
    const published=/Published ([A-Za-z]+\.? \d{1,2}, \d{4})/.exec(card);
    const publishedAt=published?longDate(published[1]):null;
    const href=/<a class="article-link" href="([^"]+)"/.exec(card);
    const url=href?validUrl(plainText(href[1])):null;
    const title=plainText(/<h3>([\s\S]*?)<\/h3>/.exec(card)?.[1]??"");
    if(!publishedAt||!url||!title)return[];
    const publisher=plainText(/<div class="article-meta"><span>([\s\S]*?)<\/span>/.exec(card)?.[1]??"");
    const rawSummary=plainText(/<p>([\s\S]*?)<\/p>/.exec(card)?.[1]??"");
    const summary=BRIEFING_BOILERPLATE.some((pattern)=>pattern.test(rawSummary))?"":truncate(rawSummary);
    return[{title,url,publishedAt,summary,...(publisher?{publisher}:{})}];
  });
}

// Strip tracking parameters so the same story from one outlet deduplicates on URL.
/** How far past the fetch time a story's date may be: clock differences and time zones, not a story from the future. */
export const FUTURE_TOLERANCE_MS=6*60*60*1000;

/** False for a story dated after the moment it was fetched (beyond FUTURE_TOLERANCE_MS): a feed's date error,
 *  which would otherwise keep the story at the top of every newest-first list. Such stories are left out. */
export function notFromTheFuture(publishedAt:string,fetchedAt:string):boolean{
  const published=Date.parse(publishedAt),fetched=Date.parse(fetchedAt);
  return Number.isFinite(published)&&Number.isFinite(fetched)&&published<=fetched+FUTURE_TOLERANCE_MS;
}

export function canonicalUrl(value:string):string{
  try{
    const url=new URL(value);
    for(const key of [...url.searchParams.keys()]){
      if(/^utm_|^(ref|fbclid|gclid|mc_cid|mc_eid|cmpid|smid)$/i.test(key))url.searchParams.delete(key);
    }
    url.hash="";
    return url.toString();
  }catch{return value;}
}
