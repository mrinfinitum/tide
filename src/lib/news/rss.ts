import {XMLParser} from "fast-xml-parser";
import {z} from "zod";
import type {AiIndustryNewsItem} from "../types/ai-capital";

const feedSchema=z.object({rss:z.object({channel:z.object({item:z.union([z.array(z.unknown()),z.unknown()])})})});
const itemSchema=z.object({title:z.string().min(1),link:z.string().url(),pubDate:z.string().optional(),description:z.string().optional()}).passthrough();

function plainText(value:string){
  return value
    .replace(/<script[\s\S]*?<\/script>/gi,"")
    .replace(/<style[\s\S]*?<\/style>/gi,"")
    .replace(/<[^>]+>/g," ")
    .replace(/&nbsp;/g," ")
    .replace(/&amp;/g,"&")
    .replace(/&quot;/g,'"')
    .replace(/&#39;|&apos;/g,"'")
    .replace(/\s+/g," ")
    .trim();
}

export function parseAiNewsFeed(xml:string,source:string):AiIndustryNewsItem[]{
  const raw=new XMLParser({ignoreAttributes:false,trimValues:true}).parse(xml) as unknown;
  const parsed=feedSchema.safeParse(raw);
  if(!parsed.success)return[];
  const items=Array.isArray(parsed.data.rss.channel.item)?parsed.data.rss.channel.item:[parsed.data.rss.channel.item];
  return items.flatMap((rawItem)=>{
    const item=itemSchema.safeParse(rawItem);
    if(!item.success)return[];
    const published=new Date(item.data.pubDate??"");
    if(!Number.isFinite(published.getTime()))return[];
    const summary=plainText(item.data.description??"");
    return[{id:`${source}:${item.data.link}`,title:plainText(item.data.title),url:item.data.link,source,publishedAt:published.toISOString(),summary:summary.length>260?`${summary.slice(0,257).trimEnd()}…`:summary}];
  });
}
