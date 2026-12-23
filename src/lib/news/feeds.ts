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

export function parseXmlFeed(xml:string):ParsedFeedItem[]{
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
    items.push({title,url,publishedAt,summary:truncate(plainText(textOf(record.description)))});
  }

  const feed=root.feed as Record<string,unknown>|undefined;
  for(const entry of asArray(feed?.entry)){
    if(!entry||typeof entry!=="object")continue;
    const record=entry as Record<string,unknown>;
    const url=validUrl(atomLink(record.link));
    const publishedAt=validDate(textOf(record.published)||textOf(record.updated));
    const title=plainText(textOf(record.title));
    if(!url||!publishedAt||!title)continue;
    items.push({title,url,publishedAt,summary:truncate(plainText(textOf(record.summary)||textOf(record.content)))});
  }
  return items;
}

const gdeltSchema=z.object({articles:z.array(z.object({url:z.string(),title:z.string(),seendate:z.string(),domain:z.string().optional(),language:z.string().optional()}).passthrough()).optional()});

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
    return[{title,url,publishedAt,summary:article.domain?`Reported by ${article.domain}`:""}];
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
