import "server-only";
import type {AiIndustryNewsItem} from "../../types/ai-capital";
import {parseAiNewsFeed} from "../../news/rss";

const feeds=[
  {source:"OpenAI",url:"https://openai.com/news/rss.xml"},
  {source:"Google AI",url:"https://blog.google/innovation-and-ai/technology/ai/rss/"},
  {source:"Microsoft AI",url:"https://news.microsoft.com/source/topics/ai/feed/"},
  {source:"NVIDIA",url:"https://blogs.nvidia.com/feed/"},
] as const;

async function loadFeed(feed:(typeof feeds)[number]){
  const response=await fetch(feed.url,{headers:{accept:"application/rss+xml, application/xml, text/xml","user-agent":"TIDE Macro Intelligence research dashboard"},next:{revalidate:300},signal:AbortSignal.timeout(10_000)});
  if(!response.ok)throw new Error(`${feed.source} feed failed (${response.status})`);
  return parseAiNewsFeed(await response.text(),feed.source);
}

export async function loadAiIndustryNews():Promise<AiIndustryNewsItem[]>{
  const results=await Promise.allSettled(feeds.map(loadFeed));
  const byUrl=new Map<string,AiIndustryNewsItem>();
  for(const result of results){
    if(result.status!=="fulfilled")continue;
    for(const item of result.value)byUrl.set(item.url,item);
  }
  const sorted=[...byUrl.values()].sort((a,b)=>new Date(b.publishedAt).getTime()-new Date(a.publishedAt).getTime());
  const sourceCounts=new Map<string,number>();
  return sorted.filter((item)=>{
    const count=sourceCounts.get(item.source)??0;
    if(count>=3)return false;
    sourceCounts.set(item.source,count+1);
    return true;
  }).slice(0,12);
}
