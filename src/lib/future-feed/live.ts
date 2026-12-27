import "server-only";
import {after} from "next/server";
import {FEED_PROVIDER,type StoredFeedItem} from "@/lib/data/repositories/future-feed";
import type {IngestionStatus} from "@/lib/data/repositories/news";
import {bucketIso,cachedFeedCounts,cachedFeedItems,cachedLatestRun} from "@/lib/data/cached-reads";
import {refreshFutureFeed} from "./refresh";
import type {FeedSource,FeedTopic} from "./sources";

/** With a daily cron as the floor, the feed counts as stale only once a whole day has gone without a run. */
export const FEED_STALE_AFTER_MINUTES=27*60;

export interface FutureFeed {
  asOf:string;
  items:StoredFeedItem[];
  counts:Record<string,number>;
  lastRun:IngestionStatus|null;
  stale:boolean;
  error:string|null;
}

/**
 * The stored feed, newest first. After the page is sent, a refresh runs if the last one began more than
 * FEED_REFRESH_MINUTES ago, so the feed keeps moving while people visit without slowing the page down.
 */
export async function loadFutureFeed(input:{limit:number;source?:FeedSource;topic?:FeedTopic;now?:Date}):Promise<FutureFeed>{
  const now=input.now??new Date();
  const asOf=now.toISOString();
  after(async()=>{try{await refreshFutureFeed();}catch{/* logged by the run row when it got that far */}});
  try{
    const [items,counts,lastRun]=await Promise.all([
      cachedFeedItems({asOfIso:bucketIso(asOf),limit:input.limit,source:input.source,topic:input.topic}),
      cachedFeedCounts(),
      cachedLatestRun(FEED_PROVIDER),
    ]);
    const minutes=lastRun?.completedAt?(now.getTime()-Date.parse(lastRun.completedAt))/60_000:null;
    return {asOf,items,counts,lastRun,stale:minutes===null||minutes>FEED_STALE_AFTER_MINUTES,error:null};
  }catch{
    return {asOf,items:[],counts:{},lastRun:null,stale:true,error:"The 2045 feed is unavailable right now; nothing is shown in its place."};
  }
}
