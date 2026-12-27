import "server-only";
import {bucketIso,cachedLatestRun,cachedRecentHeadlines} from "@/lib/data/cached-reads";
import {freshness,type FeedFreshness} from "@/lib/threat/live";
import {trackEntities,type EntityActivity} from "./entities";

export const TRACKER_WINDOW_DAYS=7;

export interface TrackerData{asOf:string;activity:EntityActivity[];storyCount:number;windowDays:number;feeds:FeedFreshness;error:string|null}

export async function loadTracker(now=new Date()):Promise<TrackerData>{
  const asOf=now.toISOString();
  const since=new Date(now.getTime()-TRACKER_WINDOW_DAYS*86_400_000).toISOString();
  try{
    const [rows,run]=await Promise.all([cachedRecentHeadlines(bucketIso(since),bucketIso(asOf),4000),cachedLatestRun("news")]);
    return {asOf,activity:trackEntities(rows),storyCount:rows.length,windowDays:TRACKER_WINDOW_DAYS,feeds:freshness(run,now),error:null};
  }catch(error){
    return {asOf,activity:trackEntities([]),storyCount:0,windowDays:TRACKER_WINDOW_DAYS,feeds:freshness(null,now),error:error instanceof Error?error.message:"Tracker data is unavailable"};
  }
}
