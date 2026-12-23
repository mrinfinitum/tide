import "server-only";
import {canonicalUrl,parseGdeltArticles,parseXmlFeed,type ParsedFeedItem} from "@/lib/news/feeds";
import {mentionsAi} from "@/lib/threat/relevance";
import {NEWS_SOURCES,type NewsSourceDefinition} from "@/lib/threat/sources";
import type {NewsItemWrite} from "@/lib/data/repositories/news";

const USER_AGENT="TIDE AI threat research dashboard";

async function fetchSource(source:NewsSourceDefinition):Promise<ParsedFeedItem[]>{
  const response=await fetch(source.url,{
    headers:{accept:source.format==="gdelt"?"application/json":"application/rss+xml, application/atom+xml, application/xml, text/xml","user-agent":USER_AGENT},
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
  return parseXmlFeed(await response.text());
}

export interface SourceFetchResult {
  source:NewsSourceDefinition;
  items:NewsItemWrite[];
  parsed:number;
  error:string|null;
}

export async function fetchAllNewsSources(fetchedAt:string,sources:readonly NewsSourceDefinition[]=NEWS_SOURCES):Promise<SourceFetchResult[]>{
  return Promise.all(sources.map(async(source)=>{
    try{
      const parsed=await fetchSource(source);
      const items=parsed
        .filter((item)=>!source.requiresAiMention||mentionsAi(item.title,item.summary))
        .sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt))
        .slice(0,source.maxItems)
        .map((item):NewsItemWrite=>({url:canonicalUrl(item.url),sourceSlug:source.slug,sourceName:source.name,sourceKind:source.kind,title:item.title.slice(0,500),summary:item.summary||null,publishedAt:item.publishedAt,availableAt:fetchedAt}));
      if(parsed.length===0)return {source,items,parsed:0,error:"Feed returned no parseable items"};
      return {source,items,parsed:parsed.length,error:null};
    }catch(error){
      return {source,items:[],parsed:0,error:error instanceof Error?error.message:"Unknown error"};
    }
  }));
}
