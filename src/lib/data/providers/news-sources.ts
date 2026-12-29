import "server-only";
import {isSexualizedContent} from "@/lib/content/sexual-content";
import {canonicalUrl,decodeFeed,notFromTheFuture,parseArmageddonBriefing,parseGdeltArticles,parseXmlFeed,type ParsedFeedItem} from "@/lib/news/feeds";
import {mentionsAi} from "@/lib/threat/relevance";
import {NEWS_SOURCES,type NewsSourceDefinition} from "@/lib/threat/sources";
import type {NewsItemWrite} from "@/lib/data/repositories/news";

const USER_AGENT="TIDE AI threat research dashboard";
const ACCEPT:Record<NewsSourceDefinition["format"],string>={
  xml:"application/rss+xml, application/atom+xml, application/xml, text/xml",
  gdelt:"application/json",
  "armageddon-html":"text/html",
};

async function fetchSource(source:NewsSourceDefinition):Promise<ParsedFeedItem[]>{
  const response=await fetch(source.url,{
    headers:{accept:ACCEPT[source.format],"user-agent":USER_AGENT},
    cache:"no-store",
    signal:AbortSignal.timeout(15_000),
  });
  if(!response.ok)throw new Error(`HTTP ${response.status}`);
  if(source.format==="gdelt"){
    const text=await response.text();
    let json:unknown;
    try{json=JSON.parse(text);}catch{throw new Error("GDELT returned a non-JSON response (often a rate limit notice)");}
    return parseGdeltArticles(json);
  }
  if(source.format==="armageddon-html"){
    // A page with no story cards means the layout changed or a bot check was served. It is
    // reported as a source failure, never worked around.
    const items=parseArmageddonBriefing(await response.text());
    if(items.length===0)throw new Error("No dated briefing stories found (page layout changed or access was blocked)");
    return items;
  }
  const xml=decodeFeed(await response.arrayBuffer(),response.headers.get("content-type"));
  const items=parseXmlFeed(xml);
  // An empty search is accepted only when a real feed came back; a consent or bot-check page is still a failure.
  if(items.length===0&&source.emptyIsNormal&&!/<channel[\s>]/i.test(xml))throw new Error("The search returned a page that is not a feed");
  return items;
}

export interface SourceFetchResult {
  source:NewsSourceDefinition;
  items:NewsItemWrite[];
  parsed:number;
  error:string|null;
}

/** Feeds read at once. Most feeds are Google News searches (one per Tracker entity), so they are read a few at a time
 *  rather than all together, to stay a polite client of one host. */
const CONCURRENT_FEEDS=8;

async function mapWithLimit<T,R>(items:readonly T[],limit:number,task:(item:T)=>Promise<R>):Promise<R[]>{
  const results:R[]=new Array(items.length);
  let next=0;
  const worker=async()=>{while(next<items.length){const index=next++;results[index]=await task(items[index]);}};
  await Promise.all(Array.from({length:Math.min(limit,items.length)},worker));
  return results;
}

export async function fetchAllNewsSources(fetchedAt:string,sources:readonly NewsSourceDefinition[]=NEWS_SOURCES):Promise<SourceFetchResult[]>{
  return mapWithLimit(sources,CONCURRENT_FEEDS,async(source)=>{
    try{
      const parsed=await fetchSource(source);
      const items=parsed
        .filter((item)=>!source.requiresAiMention||mentionsAi(item.title,item.summary))
        .filter((item)=>!isSexualizedContent(item.title,item.summary))
        .filter((item)=>notFromTheFuture(item.publishedAt,fetchedAt))
        .sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt))
        .slice(0,source.maxItems)
        .map((item):NewsItemWrite=>({url:canonicalUrl(item.url),sourceSlug:source.slug,sourceName:item.publisher?`${source.name} · ${item.publisher}`:source.name,sourceKind:source.kind,title:item.title.slice(0,500),summary:item.summary||null,publishedAt:item.publishedAt,availableAt:fetchedAt,imageUrl:item.image??null}));
      if(parsed.length===0&&!source.emptyIsNormal)return {source,items,parsed:0,error:"Feed returned no parseable items"};
      return {source,items,parsed:parsed.length,error:null};
    }catch(error){
      return {source,items:[],parsed:0,error:error instanceof Error?error.message:"Unknown error"};
    }
  });
}
