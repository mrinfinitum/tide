import "server-only";
import {fetchFeedQueries} from "@/lib/data/providers/future-feed";
import {finishIngestionRun} from "@/lib/data/repositories/ingestion";
import {claimFeedRefresh,insertFeedItems} from "@/lib/data/repositories/future-feed";
import {acceptFeedItems,CURATED_FEED_ITEMS,FEED_QUERIES} from "./sources";

/** A page view refreshes the feed when the last run began longer ago than this. A daily cron is the floor. */
export const FEED_REFRESH_MINUTES=45;

export interface FeedRefreshResult {runId:string;status:string;queries:number;newItems:number;errors:{source:string;message:string}[]}

/** Fetches every source and stores new items. Returns null when a run started too recently. */
export async function refreshFutureFeed(minIntervalMinutes=FEED_REFRESH_MINUTES):Promise<FeedRefreshResult|null>{
  const startedAt=new Date().toISOString();
  const runId=await claimFeedRefresh({startedAt,minIntervalMinutes,requested:FEED_QUERIES.length,metadata:{queries:FEED_QUERIES.map((q)=>`${q.source}:${q.query}`)}});
  if(!runId)return null;
  const results=await fetchFeedQueries(startedAt);
  const attempted=results.filter((result)=>!result.skipped);
  const errors=attempted.filter((result)=>result.error).map((result)=>({source:`${result.query.source}:${result.query.query}`,message:result.error as string}));
  let written=0;
  try{written=await insertFeedItems(acceptFeedItems([...CURATED_FEED_ITEMS,...results.flatMap((result)=>result.items)]));}
  catch(error){errors.push({source:"database",message:error instanceof Error?error.message:"Unknown error"});}
  const successful=attempted.length-errors.filter((error)=>error.source!=="database").length;
  const status=errors.length===0?"success":successful>0&&!errors.some((error)=>error.source==="database")?"partial":"failed";
  await finishIngestionRun(runId,{completedAt:new Date().toISOString(),status,successfulSeries:successful,failedSeries:attempted.length-successful,observationsWritten:written,errors});
  return {runId,status,queries:attempted.length,newItems:written,errors};
}
