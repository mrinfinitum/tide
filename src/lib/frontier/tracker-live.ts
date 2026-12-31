import "server-only";
import {cachedLatestRun,cachedTrackerActivity,dayIso} from "@/lib/data/cached-reads";
import {freshness,type FeedFreshness} from "@/lib/threat/live";
import {ENTITIES,trackEntities,type EntityActivity} from "./entities";
import {temporarilyDown} from "@/lib/data/public-error";

/** The tracker counts the last seven calendar days in UTC: today so far and the six days before it. */
export const TRACKER_WINDOW_DAYS=7;
// About 3,400 stories a week came from the topic feeds; the per-entity searches add about 500 a day (checked 2026-12-27).
const HEADLINE_LIMIT=12000;

export interface TrackerData{asOf:string;activity:EntityActivity[];storyCount:number;windowDays:number;feeds:FeedFreshness;error:string|null}

export async function loadTracker(now=new Date()):Promise<TrackerData>{
  const asOf=now.toISOString();
  // A window starting at a UTC midnight keeps the cache key the same all day; the daily jobs refresh it when they write.
  const since=dayIso(new Date(now.getTime()-(TRACKER_WINDOW_DAYS-1)*86_400_000).toISOString());
  try{
    const [result,run]=await Promise.all([cachedTrackerActivity(since,HEADLINE_LIMIT),cachedLatestRun("news")]);
    const bySlug=new Map(result.activity.map((item)=>[item.slug,item]));
    const activity=ENTITIES.map((entity)=>({entity,count:bySlug.get(entity.slug)?.count??0,stories:bySlug.get(entity.slug)?.stories??[]}));
    return {asOf,activity,storyCount:result.storyCount,windowDays:TRACKER_WINDOW_DAYS,feeds:freshness(run,now),error:null};
  }catch(error){
    return {asOf,activity:trackEntities([]),storyCount:0,windowDays:TRACKER_WINDOW_DAYS,feeds:freshness(null,now),error:temporarilyDown("The tracker",error)};
  }
}
