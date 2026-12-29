import type {AiIndustryNewsItem} from "../types/ai-capital";
import {parseXmlFeed} from "./feeds";

/** WordPress feeds that send no excerpt put only "The post X appeared first on Y." in the description. */
const WORDPRESS_FOOTER=/^The post .+ appeared first on .+\.?$/i;
const SUMMARY_CHARS=260;

/** A company's own news feed (RSS or Atom) as industry-news items, with the picture the company attached to each
 *  post in its feed, when it attached one. Items without a valid link, title or date are dropped. */
export function parseAiNewsFeed(xml:string,source:string):AiIndustryNewsItem[]{
  return parseXmlFeed(xml).map((item)=>{
    const text=WORDPRESS_FOOTER.test(item.summary)?"":item.summary;
    const summary=text.length>SUMMARY_CHARS?`${text.slice(0,SUMMARY_CHARS-3).trimEnd()}…`:text;
    return {id:`${source}:${item.url}`,title:item.title,url:item.url,source,publishedAt:item.publishedAt,summary,...(item.image?{image:item.image}:{})};
  });
}
