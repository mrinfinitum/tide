import "server-only";
import {unstable_cache} from "next/cache";
import {listColumns} from "@/lib/data/repositories/columns";
import {countFeedItems,listFeedItems} from "@/lib/data/repositories/future-feed";
import {listRegulatoryDocuments} from "@/lib/data/repositories/regulatory-documents";
import {fredHistoriesFromRows,readFredRows,type FredHistoryResult} from "@/lib/data/repositories/fred-observations";
import {countUnclassifiedSince,latestIngestionRun,loadClassifiedStories,loadHeadlinesLike,loadNewsDesk,loadNewsStories,loadNewsStory,loadRecentHeadlines,firstHeadlineAvailableAt} from "@/lib/data/repositories/news";

// Shared, short-lived copies of the database reads that pages make on every visit. The feeds and scores are
// written once a day by the cron jobs, so a page re-reading the same rows from Neon for every visitor only spends
// the database's network allowance. Each read below is kept for READ_TTL_SECONDS and shared by every page and
// visitor that asks the same question. Jobs keep calling the repositories directly and always read fresh rows.
//
// Time windows are rounded down to the cache period first (bucketIso), so requests within the same few minutes
// ask the same question. Rounding down can only leave out the newest few minutes of rows; it never admits a row
// that was not yet available at the real time, so it cannot introduce look-ahead.

import {READ_TTL_SECONDS} from "@/lib/data/time-bucket";
import {packForIndex,unpackForIndex} from "@/lib/threat/engine";
export {bucketIso,READ_TTL_SECONDS} from "@/lib/data/time-bucket";

/** A cached copy of a read. Results must be plain JSON (strings, numbers, arrays, objects); failures are not cached. */
function cachedRead<A extends unknown[],R>(name:string,read:(...args:A)=>Promise<R>,ttl=READ_TTL_SECONDS):(...args:A)=>Promise<R>{
  return unstable_cache(read,[`db-read:${name}`],{revalidate:ttl,tags:["db-read",`db-read:${name}`]});
}

// Packed to what the threat index reads: the full list passed Next's 2 MB cache limit, so it was never cached.
const cachedIndexPack=cachedRead("classified-stories-pack",(promptVersion:number,sinceIso:string)=>loadClassifiedStories(promptVersion,sinceIso).then(packForIndex));
export const cachedClassifiedStories=async(promptVersion:number,sinceIso:string)=>unpackForIndex(await cachedIndexPack(promptVersion,sinceIso));
export const cachedUnclassifiedCount=cachedRead("unclassified-count",(promptVersion:number,sinceIso:string,asOfIso:string)=>countUnclassifiedSince(promptVersion,sinceIso,asOfIso));
export const cachedLatestRun=cachedRead("latest-run",(provider:string)=>latestIngestionRun(provider));
export const cachedNewsDesk=cachedRead("news-desk",(promptVersion:number,sinceIso:string,limit:number,relevantOnly:boolean)=>loadNewsDesk(promptVersion,sinceIso,limit,relevantOnly));
export const cachedRecentHeadlines=cachedRead("recent-headlines",(sinceIso:string,asOfIso:string,limit:number)=>loadRecentHeadlines(sinceIso,asOfIso,limit));
export const cachedHeadlinesLike=cachedRead("headlines-like",(patterns:readonly string[],sinceIso:string,asOfIso:string,limit:number)=>loadHeadlinesLike(patterns,sinceIso,asOfIso,limit));
export const cachedFirstHeadline=cachedRead("first-headline",()=>firstHeadlineAvailableAt(),3600);
/** One story rarely changes once classified: kept for 15 minutes. */
export const cachedNewsStory=cachedRead("news-story",(promptVersion:number,id:string)=>loadNewsStory(promptVersion,id),900);
export const cachedNewsStories=cachedRead("news-stories",(promptVersion:number,ids:readonly string[])=>loadNewsStories(promptVersion,ids));

const cachedFredRows=cachedRead("fred-rows",(symbols:readonly string[],since:string)=>readFredRows(symbols,since));
/** getFredHistories for pages: the same result, built from a shared cached copy of the rows. */
export async function getFredHistoriesCached(symbols:readonly string[],since="2025-01-01"):Promise<FredHistoryResult>{
  try{
    if(!symbols.length)return{histories:new Map(),error:"No indicators were requested"};
    return fredHistoriesFromRows(await cachedFredRows([...new Set(symbols)].sort(),since));
  }catch(error){
    return {histories:new Map(),error:error instanceof Error?error.message:"Unable to load FRED observations"};
  }
}

export const cachedColumns=cachedRead("columns",(input:{asOfIso:string;limit:number;writers?:readonly string[]})=>listColumns(input));
export const cachedFeedItems=cachedRead("feed-items",(input:{asOfIso:string;limit:number;source?:string;topic?:string})=>listFeedItems(input as Parameters<typeof listFeedItems>[0]));
export const cachedFeedCounts=cachedRead("feed-counts",()=>countFeedItems());
export const cachedRegulatoryDocuments=cachedRead("regulatory-documents",(source:string,limit:number)=>listRegulatoryDocuments(source,limit),900);
