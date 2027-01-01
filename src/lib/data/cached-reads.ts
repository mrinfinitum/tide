import "server-only";
import {unstable_cache} from "next/cache";
import {listColumns} from "@/lib/data/repositories/columns";
import {countFeedItems,listFeedItems} from "@/lib/data/repositories/future-feed";
import {listRegulatoryDocuments} from "@/lib/data/repositories/regulatory-documents";
import {listApprovedDrafts} from "@/lib/data/repositories/spotlight-drafts";
import {fredHistoriesFromRows,readFredRows,type FredHistoryResult} from "@/lib/data/repositories/fred-observations";
import {countUnclassifiedSince,headlineUrls,latestIngestionRun,loadDeskVolume,loadIndexPack,loadHeadlinesLike,loadNewsDesk,loadNewsStories,loadNewsStory,loadRecentHeadlineTexts,firstHeadlineAvailableAt} from "@/lib/data/repositories/news";
import {trackEntities,type TrackedStory} from "@/lib/frontier/entities";

// Shared, short-lived copies of the database reads that pages make on every visit. The feeds and scores are
// written once a day by the cron jobs, so a page re-reading the same rows from Neon for every visitor only spends
// the database's network allowance. Each read below is kept for READ_TTL_SECONDS and shared by every page and
// visitor that asks the same question. Jobs keep calling the repositories directly and always read fresh rows.
//
// Time windows are rounded down to the cache period first (bucketIso), so requests within the same few minutes
// ask the same question. Rounding down can only leave out the newest few minutes of rows; it never admits a row
// that was not yet available at the real time, so it cannot introduce look-ahead.

import {DAY_READ_TTL_SECONDS,READ_TTL_SECONDS,dayIso} from "@/lib/data/time-bucket";
import {measuredRead} from "@/lib/data/measured-read";
import {unpackForIndex} from "@/lib/threat/engine";
export {bucketIso,dayIso,READ_TTL_SECONDS} from "@/lib/data/time-bucket";

/** Next refuses to cache a result over 2 MB and then reads the database on every request, so each read below is
 *  shaped to stay well under it: packed or reduced in SQL, or cached as a computed result instead of raw rows. */

/** A cached copy of a read. Results must be plain JSON (strings, numbers, arrays, objects); failures are not cached. */
function cachedRead<A extends unknown[],R>(name:string,read:(...args:A)=>Promise<R>,ttl=READ_TTL_SECONDS):(...args:A)=>Promise<R>{
  return unstable_cache(measuredRead(name,read),[`db-read:${name}`],{revalidate:ttl,tags:["db-read",`db-read:${name}`]});
}


// Packed in SQL to what the threat index reads. Callers pass a window start rounded to the day (dayIso): the index
// filters to its exact window itself, so the extra older rows change nothing.
const cachedIndexPack=cachedRead("classified-stories-pack",(promptVersion:number,sinceIso:string)=>loadIndexPack(promptVersion,sinceIso),DAY_READ_TTL_SECONDS);
export const cachedClassifiedStories=async(promptVersion:number,sinceIso:string)=>unpackForIndex(await cachedIndexPack(promptVersion,sinceIso));
export const cachedUnclassifiedCount=cachedRead("unclassified-count",(promptVersion:number,sinceIso:string,asOfIso:string)=>countUnclassifiedSince(promptVersion,sinceIso,asOfIso));
export const cachedLatestRun=cachedRead("latest-run",(provider:string)=>latestIngestionRun(provider));
export const cachedNewsDesk=cachedRead("news-desk",(promptVersion:number,sinceIso:string,limit:number,relevantOnly:boolean,withLaunches:boolean)=>loadNewsDesk(promptVersion,sinceIso,limit,relevantOnly,withLaunches),DAY_READ_TTL_SECONDS);
/** The desk's counts over its whole window (a few hundred small rows), refreshed when news is ingested or classified. */
export const cachedDeskVolume=cachedRead("news-volume",(promptVersion:number,sinceIso:string,withLaunches:boolean)=>loadDeskVolume(promptVersion,sinceIso,withLaunches),DAY_READ_TTL_SECONDS);
/** The tracker's per-entity counts and latest stories since a day-rounded start, computed from the headlines' text
 *  and cached as that small result. Only the stories shown have their URLs read. */
export const cachedTrackerActivity=cachedRead("tracker-activity",async(sinceIso:string,limit:number):Promise<{storyCount:number;activity:{slug:string;count:number;stories:TrackedStory[]}[]}>=>{
  const rows=await loadRecentHeadlineTexts(sinceIso,limit);
  const activity=trackEntities(rows.map((row)=>({...row,url:""})));
  const urls=await headlineUrls(activity.flatMap((item)=>item.stories.map((story)=>story.id)));
  return {storyCount:rows.length,activity:activity.map((item)=>({slug:item.entity.slug,count:item.count,stories:item.stories.map((story)=>({...story,url:urls.get(story.id)??""}))}))};
},DAY_READ_TTL_SECONDS);
/** Headlines matching any pattern since a day-rounded start. Every stored row is already available, so the cache
 *  key leaves out the time of the request (which would make a new entry every hour) and the read uses the fill time. */
export const cachedHeadlinesLike=cachedRead("headlines-like",(patterns:readonly string[],sinceIso:string,limit:number)=>loadHeadlinesLike(patterns,sinceIso,new Date().toISOString(),limit),DAY_READ_TTL_SECONDS);
/** Headlines matching any pattern over the last `windowDays` days, newest first. The key holds only the window's
 *  length, not its start date, so an entry is not re-read when the date rolls over at midnight: it is filled once
 *  after each news ingest (which marks it stale), from a window that starts a day early so it covers the whole
 *  window until the next fill. Callers keep only the rows inside their own window. */
export const cachedHeadlinesInWindow=cachedRead("headlines-window",(patterns:readonly string[],windowDays:number,limit:number)=>{
  const now=new Date();
  return loadHeadlinesLike(patterns,dayIso(new Date(now.getTime()-(windowDays+1)*86_400_000).toISOString()),now.toISOString(),limit);
},2*DAY_READ_TTL_SECONDS);
export const cachedFirstHeadline=cachedRead("first-headline",()=>firstHeadlineAvailableAt(),3600);
/** One story rarely changes once classified: kept for 15 minutes. */
export const cachedNewsStory=cachedRead("news-story",(promptVersion:number,id:string)=>loadNewsStory(promptVersion,id),900);
export const cachedNewsStories=cachedRead("news-stories",(promptVersion:number,ids:readonly string[])=>loadNewsStories(promptVersion,ids));

// One cached copy per series from a shared start date, so pages asking for different sets and starts share entries
// and no single entry can pass the 2 MB limit. Each page then keeps only the rows from its own start date.
const FRED_FLOOR="2023-01-01";
const cachedFredSeries=cachedRead("fred-series",(symbol:string,since:string)=>readFredRows([symbol],since),DAY_READ_TTL_SECONDS);
/** getFredHistories for pages: the same result, built from shared cached copies of each series. */
export async function getFredHistoriesCached(symbols:readonly string[],since="2025-01-01"):Promise<FredHistoryResult>{
  try{
    if(!symbols.length)return{histories:new Map(),error:"No indicators were requested"};
    const floor=since<FRED_FLOOR?since:FRED_FLOOR;
    const series=await Promise.all([...new Set(symbols)].sort().map((symbol)=>cachedFredSeries(symbol,floor)));
    return fredHistoriesFromRows(series.flat().filter((row)=>row.observationDate>=since));
  }catch(error){
    return {histories:new Map(),error:error instanceof Error?error.message:"Unable to load FRED observations"};
  }
}

export const cachedColumns=cachedRead("columns",(input:{asOfIso:string;limit:number;writers?:readonly string[]})=>listColumns(input));
export const cachedFeedItems=cachedRead("feed-items",(input:{asOfIso:string;limit:number;source?:string;topic?:string})=>listFeedItems(input as Parameters<typeof listFeedItems>[0]));
export const cachedFeedCounts=cachedRead("feed-counts",()=>countFeedItems());
export const cachedRegulatoryDocuments=cachedRead("regulatory-documents",(source:string,limit:number)=>listRegulatoryDocuments(source,limit),DAY_READ_TTL_SECONDS);
/** Approved "In focus" drafts. Approving or rejecting one marks this stale at once (see the editors' actions). */
export const cachedApprovedDrafts=cachedRead("approved-spotlights",(limit:number)=>listApprovedDrafts(limit),DAY_READ_TTL_SECONDS);
