import "server-only";
import {cachedFirstHeadline,cachedHeadlinesInWindow,cachedLatestRun} from "@/lib/data/cached-reads";
import {freshness,type FeedFreshness} from "@/lib/threat/live";
import {entityLikePatterns,type EntityDefinition} from "./entities";
import {chartBuckets,countsPer,storiesNaming,type EntityStory} from "./entity-news";
import {temporarilyDown} from "@/lib/data/public-error";

export const ENTITY_WINDOW_DAYS=90;

export interface EntityNews{
  asOf:string; stories:EntityStory[];
  /** Mentions per bucket, oldest first; bucketDays is 1 (daily) or 7 (weekly). */
  series:{start:string;count:number}[]; bucketDays:1|7;
  lastWeek:number; windowDays:number;
  /** When headline collection began, if that is inside the window (counts before it are incomplete). */
  collectedFrom:string|null;
  feeds:FeedFreshness; error:string|null; truncated:boolean;
}

const LIMIT=1500;

/** Every stored headline naming the entity in the last 90 days, with counts per day or week. */
export async function loadEntityNews(entity:EntityDefinition,now=new Date()):Promise<EntityNews>{
  const asOf=now.toISOString();
  const since=new Date(now.getTime()-ENTITY_WINDOW_DAYS*86_400_000).toISOString();
  try{
    const [rows,run,first]=await Promise.all([cachedHeadlinesInWindow(entityLikePatterns(entity),ENTITY_WINDOW_DAYS,LIMIT),cachedLatestRun("news"),cachedFirstHeadline()]);
    const stories=storiesNaming(entity.slug,rows.filter((row)=>row.publishedAt>=since).map(({id,url,title,sourceName,publishedAt,summary,imageUrl})=>({id,url,title,sourceName,publishedAt,summary,imageUrl})));
    const collectedFrom=first&&first>since?first:null;
    const {bucketDays,buckets}=chartBuckets(collectedFrom,asOf,ENTITY_WINDOW_DAYS);
    const lastWeek=countsPer(stories,asOf,7,1)[0].count;
    return {asOf,stories,series:countsPer(stories,asOf,bucketDays,buckets),bucketDays,lastWeek,windowDays:ENTITY_WINDOW_DAYS,collectedFrom,feeds:freshness(run,now),error:null,truncated:rows.length>=LIMIT};
  }catch(error){
    return {asOf,stories:[],series:[],bucketDays:7,lastWeek:0,windowDays:ENTITY_WINDOW_DAYS,collectedFrom:null,feeds:freshness(null,now),error:temporarilyDown("News",error),truncated:false};
  }
}
