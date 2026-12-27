// The 2045 feed: pictures of the future that people publish today, gathered from open sources. Every item
// keeps where it came from, who made it, its license (when the source states one) and when it was published
// and retrieved. Nothing here fetches: the parsers turn each source's JSON into feed items, and the filters
// decide what may be shown. Providers in src/lib/data/providers/future-feed.ts do the fetching.
import {isSexualizedContent} from "@/lib/content/sexual-content";

export type FeedSource="nasa"|"commons"|"mastodon"|"instagram";

export const FEED_TOPICS=["Space","Robots","Energy","Cities","Transport","Solarpunk","Retrofuture","Sci-fi art","Inventions"] as const;
export type FeedTopic=(typeof FEED_TOPICS)[number];

export const SOURCE_LABELS:Record<FeedSource,string>={
  nasa:"NASA",
  commons:"Wikimedia Commons",
  mastodon:"Mastodon",
  instagram:"Instagram",
};

/** One query against one source. `query` is a NASA search, a Commons category, or a hashtag without the #. */
export interface FeedQuery {source:FeedSource;query:string;topic:FeedTopic;}

export const FEED_QUERIES:readonly FeedQuery[]=[
  {source:"nasa",query:"artist concept",topic:"Space"},
  {source:"nasa",query:"illustration",topic:"Space"},
  {source:"commons",query:"Solarpunk",topic:"Solarpunk"},
  {source:"commons",query:"Retrofuturism",topic:"Retrofuture"},
  {source:"commons",query:"Science fiction art",topic:"Sci-fi art"},
  {source:"commons",query:"Space colonization",topic:"Space"},
  {source:"commons",query:"O'Neill cylinders",topic:"Space"},
  {source:"commons",query:"Space elevators",topic:"Space"},
  {source:"commons",query:"Agrivoltaics",topic:"Energy"},
  {source:"commons",query:"Floating wind turbines",topic:"Energy"},
  {source:"commons",query:"Humanoid robots",topic:"Robots"},
  {source:"commons",query:"Hyperloop",topic:"Transport"},
  {source:"commons",query:"Megastructures",topic:"Cities"},
  {source:"mastodon",query:"solarpunk",topic:"Solarpunk"},
  {source:"mastodon",query:"futurism",topic:"Retrofuture"},
  {source:"mastodon",query:"spaceart",topic:"Space"},
  {source:"mastodon",query:"retrofuturism",topic:"Retrofuture"},
  {source:"instagram",query:"solarpunk",topic:"Solarpunk"},
  {source:"instagram",query:"futurecity",topic:"Cities"},
  {source:"instagram",query:"spaceart",topic:"Space"},
];

export interface FeedItemWrite {
  source:FeedSource;
  /** The source's own id for the item, unique within the source. */
  sourceId:string;
  /** The page the item links to, on the source's site. */
  url:string;
  title:string;
  text:string|null;
  author:string|null;
  authorUrl:string|null;
  /** As the source states it, for example "CC BY-SA 4.0". Null when the source gives none. */
  license:string|null;
  imageUrl:string|null;
  imageAlt:string|null;
  imageWidth:number|null;
  imageHeight:number|null;
  topic:FeedTopic;
  tag:string;
  publishedAt:string;
  retrievedAt:string;
}

// Words that keep an item off the page whatever its source. Matched as whole words, case ignored.
const BLOCKED_WORDS=["nsfw","nude","nudity","porn","gore","onlyfans","giveaway","airdrop","presale","memecoin","casino","betting"];
const blocked=new RegExp(`\\b(${BLOCKED_WORDS.join("|")})\\b`,"i");

/** False when the text names something the feed never shows. */
export function passesBlocklist(...texts:(string|null|undefined)[]):boolean{
  return !texts.some((text)=>text&&blocked.test(text))&&!isSexualizedContent(...texts);
}

const ENTITIES:Record<string,string>={amp:"&",lt:"<",gt:">",quot:"\"","#39":"'",apos:"'",nbsp:" "};

/** Plain text from a fragment of HTML: tags dropped, line breaks kept, common entities decoded. */
export function stripHtml(html:string):string{
  return html
    .replace(/<br\s*\/?>/gi,"\n")
    .replace(/<\/p>\s*<p[^>]*>/gi,"\n\n")
    .replace(/<[^>]+>/g,"")
    .replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi,(match,code:string)=>{
      const key=code.toLowerCase();
      if(ENTITIES[key])return ENTITIES[key];
      if(key.startsWith("#x"))return String.fromCodePoint(parseInt(key.slice(2),16));
      if(key.startsWith("#"))return String.fromCodePoint(parseInt(key.slice(1),10));
      return match;
    })
    .replace(/[ \t]+/g," ")
    .replace(/\n{3,}/g,"\n\n")
    .trim();
}

const clip=(text:string,max:number)=>text.length<=max?text:`${text.slice(0,max-1).trimEnd()}…`;
const isRecord=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==="object"&&!Array.isArray(value);
const str=(value:unknown)=>typeof value==="string"&&value.trim()?value.trim():null;
const num=(value:unknown)=>typeof value==="number"&&Number.isFinite(value)&&value>0?Math.round(value):null;
const iso=(value:unknown)=>{const text=str(value);if(!text)return null;const time=Date.parse(text);return Number.isNaN(time)?null:new Date(time).toISOString();};

const NASA_CONCEPT=/\b(artist'?s? (concept|impression|rendering)|concept art|illustration|render(ing)?)\b/i;

/** NASA Image and Video Library search results. NASA images are generally free to use under NASA's media guidelines. */
export function parseNasa(json:unknown,query:FeedQuery,retrievedAt:string):FeedItemWrite[]{
  const items=isRecord(json)&&isRecord(json.collection)&&Array.isArray(json.collection.items)?json.collection.items:[];
  return items.flatMap((item):FeedItemWrite[]=>{
    if(!isRecord(item)||!Array.isArray(item.data)||!Array.isArray(item.links))return[];
    const data=item.data[0];
    if(!isRecord(data)||data.media_type!=="image")return[];
    const id=str(data.nasa_id),title=str(data.title),publishedAt=iso(data.date_created);
    if(!id||!title||!publishedAt)return[];
    // Only pictures of what does not exist yet: artist's concepts, illustrations and renders, not press photos.
    const keywords=Array.isArray(data.keywords)?data.keywords.filter((k):k is string=>typeof k==="string").join(" "):"";
    if(!NASA_CONCEPT.test(`${title} ${keywords}`))return[];
    const links=item.links.filter(isRecord);
    const image=links.find((link)=>typeof link.href==="string"&&link.href.endsWith("~medium.jpg"))??links.find((link)=>link.rel==="preview");
    const imageUrl=image?str(image.href):null;
    if(!imageUrl)return[];
    const description=str(data.description_508)??str(data.description);
    return [{
      source:"nasa",sourceId:id,url:`https://images.nasa.gov/details/${encodeURIComponent(id)}`,
      title:clip(title,200),text:description?clip(stripHtml(description),400):null,
      author:str(data.secondary_creator)??str(data.photographer)??(str(data.center)?`NASA ${str(data.center)}`:"NASA"),authorUrl:null,
      license:"NASA media guidelines",imageUrl,imageAlt:description?clip(stripHtml(description),300):title,
      imageWidth:num(image?.width),imageHeight:num(image?.height),
      topic:query.topic,tag:query.query,publishedAt,retrievedAt,
    }];
  });
}

/** The address without its query, which Commons fills with tracking parameters. */
const withoutQuery=(url:string|null)=>{if(!url)return null;try{const parsed=new URL(url);parsed.search="";parsed.hash="";return parsed.toString();}catch{return null;}};

const OPEN_LICENSE=/^(cc0|cc[ -]by(-sa)?[ -]?\d|public domain|pd[ -])/i;

/** Wikimedia Commons files from a category (generator=categorymembers, prop=imageinfo with extmetadata). Only freely licensed files are kept. */
export function parseCommons(json:unknown,query:FeedQuery,retrievedAt:string):FeedItemWrite[]{
  const pages=isRecord(json)&&isRecord(json.query)&&isRecord(json.query.pages)?Object.values(json.query.pages):[];
  return pages.flatMap((page):FeedItemWrite[]=>{
    if(!isRecord(page)||!Array.isArray(page.imageinfo))return[];
    const info=page.imageinfo[0];
    if(!isRecord(info))return[];
    const meta=isRecord(info.extmetadata)?info.extmetadata:{};
    const field=(name:string)=>{const entry=meta[name];return isRecord(entry)?str(entry.value):null;};
    const license=field("LicenseShortName");
    const mime=str(info.mime)??"";
    const imageUrl=withoutQuery(str(info.thumburl)),url=str(info.descriptionurl),publishedAt=iso(info.timestamp);
    const pageId=typeof page.pageid==="number"?String(page.pageid):null;
    if(!license||!OPEN_LICENSE.test(license)||!/^image\/(jpeg|png|webp|tiff)$/.test(mime)||!imageUrl||!url||!publishedAt||!pageId)return[];
    const fileTitle=str(page.title)?.replace(/^File:/,"").replace(/\.[a-z0-9]+$/i,"").replace(/_/g," ")??"Untitled";
    const description=field("ImageDescription");
    const artist=field("Artist");
    const title=field("ObjectName")??fileTitle;
    return [{
      source:"commons",sourceId:pageId,url,title:clip(stripHtml(title),200),
      text:description?clip(stripHtml(description),400):null,
      author:artist?clip(stripHtml(artist),120):null,authorUrl:null,license,
      imageUrl,imageAlt:description?clip(stripHtml(description),300):clip(stripHtml(title),200),
      imageWidth:num(info.thumbwidth),imageHeight:num(info.thumbheight),
      topic:query.topic,tag:query.query,publishedAt,retrievedAt,
    }];
  });
}

/** Mastodon images are shown only from the instance's own media server, which the site's image optimizer allows. */
export const MASTODON_INSTANCE="mastodon.social";
const MASTODON_MEDIA=/^https:\/\/files\.mastodon\.social\/(cache\/)?media_attachments\//;

/**
 * Public posts from a Mastodon hashtag timeline. A post is kept only when its author has opted in to being
 * discoverable and indexed by search, is not a bot, and the post is public, not a reply, not marked
 * sensitive, carries no content warning and has an image with alt text.
 */
export function parseMastodon(json:unknown,query:FeedQuery,retrievedAt:string):FeedItemWrite[]{
  if(!Array.isArray(json))return[];
  return json.flatMap((status):FeedItemWrite[]=>{
    if(!isRecord(status)||!isRecord(status.account))return[];
    const account=status.account;
    if(account.discoverable!==true||account.indexable!==true||account.noindex===true||account.bot===true)return[];
    if(status.visibility!=="public"||status.sensitive===true||status.in_reply_to_id||str(status.spoiler_text))return[];
    const media=Array.isArray(status.media_attachments)?status.media_attachments.filter(isRecord).find((m)=>m.type==="image"&&typeof m.preview_url==="string"&&MASTODON_MEDIA.test(m.preview_url)):undefined;
    const id=str(status.id),url=str(status.url),publishedAt=iso(status.created_at);
    // Alt text is required: it describes the picture for people who cannot see it, and screenshots of text rarely have it.
    const alt=media?str(media.description):null;
    if(!media||!alt||alt.length<15||!id||!url||!publishedAt)return[];
    const text=stripHtml(typeof status.content==="string"?status.content:"");
    const acct=str(account.acct);
    const small=isRecord(media.meta)&&isRecord(media.meta.small)?media.meta.small:{};
    const firstLine=text.split("\n").find((line)=>line.trim())??"";
    return [{
      source:"mastodon",sourceId:id,url,
      title:clip(firstLine||`#${query.query} on Mastodon`,200),text:text?clip(text,400):null,
      author:acct?`@${acct}`:null,authorUrl:str(account.url),license:null,
      imageUrl:media.preview_url as string,imageAlt:clip(alt,300),
      imageWidth:num(small.width),imageHeight:num(small.height),
      topic:query.topic,tag:query.query,publishedAt,retrievedAt,
    }];
  });
}

/**
 * Instagram hashtag media (Graph API /{hashtag-id}/top_media or recent_media). Instagram images are not
 * copied or resized here: the page links to the post and loads Instagram's own embed only when a visitor
 * asks for it.
 */
export function parseInstagram(json:unknown,query:FeedQuery,retrievedAt:string):FeedItemWrite[]{
  const items=isRecord(json)&&Array.isArray(json.data)?json.data:[];
  return items.flatMap((media):FeedItemWrite[]=>{
    if(!isRecord(media))return[];
    if(media.media_type!=="IMAGE"&&media.media_type!=="CAROUSEL_ALBUM")return[];
    const id=str(media.id),url=str(media.permalink),publishedAt=iso(media.timestamp);
    if(!id||!url||!/^https:\/\/www\.instagram\.com\/(p|reel)\/[\w-]+\/?$/.test(url)||!publishedAt)return[];
    const caption=str(media.caption)??"";
    const firstLine=caption.split("\n").find((line)=>line.trim())??"";
    return [{
      source:"instagram",sourceId:id,url,
      title:clip(firstLine||`#${query.query} on Instagram`,200),text:caption?clip(caption,400):null,
      author:null,authorUrl:null,license:null,imageUrl:null,imageAlt:null,imageWidth:null,imageHeight:null,
      topic:query.topic,tag:query.query,publishedAt,retrievedAt,
    }];
  });
}

/**
 * Posts added to the feed by hand, each with why it is here. They keep their real publish date (so an old post sits
 * where its date puts it, not at the top), are credited to the account that posted them, and are shown only through
 * the platform's own embed. Written by the feed refresh like any fetched item; already stored items are left alone.
 */
export const CURATED_FEED_ITEMS:readonly FeedItemWrite[]=[
  // Added 2026-12-27 at the editor's request. A compilation reposted by @airesearches that names none of the
  // inventions or their makers, so the description says it is unverified. Publish time decoded from the post id.
  {source:"instagram",sourceId:"3431743333755423535",url:"https://www.instagram.com/p/C-gAGFAzosv/",
    title:"Inventions that look like science fiction (a compilation)",
    text:"A carousel of clips reposted by @airesearches. The post does not name the inventions or who made them, so none of them is verified here, and some may be concept renders.",
    author:"@airesearches",authorUrl:"https://www.instagram.com/airesearches/",license:null,
    imageUrl:null,imageAlt:null,imageWidth:null,imageHeight:null,
    topic:"Inventions",tag:"technology",publishedAt:"2024-08-10T18:48:26.000Z",retrievedAt:"2026-12-27T00:30:00.000Z"},
];

/** The items that may be shown: allowed by the blocklist, and with an image unless the source is embedded. */
export function acceptFeedItems(items:readonly FeedItemWrite[]):FeedItemWrite[]{
  const seen=new Set<string>();
  return items.filter((item)=>{
    const key=`${item.source}:${item.sourceId}`;
    if(seen.has(key))return false;
    seen.add(key);
    if(item.source!=="instagram"&&!item.imageUrl)return false;
    return passesBlocklist(item.title,item.text,item.author,item.imageAlt);
  });
}

/** The Instagram post's embed address, or null when the link is not a post. */
export function instagramEmbedUrl(permalink:string):string|null{
  const match=/^https:\/\/www\.instagram\.com\/(p|reel)\/([\w-]+)\/?$/.exec(permalink);
  return match?`https://www.instagram.com/${match[1]}/${match[2]}/embed/`:null;
}
