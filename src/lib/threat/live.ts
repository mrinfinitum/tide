import "server-only";
import {getFredHistoriesCached} from "@/lib/data/cached-reads";
import {bucketIso,dayIso,cachedClassifiedStories,cachedDeskVolume,cachedLatestRun,cachedNewsDesk,cachedNewsStories,cachedNewsStory,cachedUnclassifiedCount} from "@/lib/data/cached-reads";
import {listThreatSnapshots,type DeskVolumeRow,type IngestionStatus,type NewsDeskRow,type ThreatSnapshotPoint} from "@/lib/data/repositories/news";
import {buildExposureMetric,EXPOSURE_METRICS,type ExposureMetric} from "./economic-exposure";
import {computeThreatIndex,THREAT_INDEX_CONFIG,type ThreatIndexResult} from "./engine";
import {activeTagger,type ActiveTagger} from "./tagger-config";
import {splitHeadline} from "@/lib/headline";
import {displayableNewsImage} from "@/lib/news/image-hosts";
import {oneRowPerStory} from "@/lib/news/unique";
import {temporarilyDown} from "@/lib/data/public-error";

/** The same story from several feeds is shown once, preferring the copy with the publisher's picture. */
const oneEach=(rows:NewsDeskRow[])=>oneRowPerStory(rows,(row)=>splitHeadline(row.title,row.sourceName).headline,(row)=>displayableNewsImage(row.imageUrl)!==null);

const DAY_MS=86_400_000;
/** The news desk shows at most this many stories; a full page means there were more. */
export const NEWS_DESK_LIMIT=400;
// Ingestion runs once a day, and Vercel Hobby may start it anywhere in its scheduled hour,
// so feeds count as stale only after a run has been missed.
export const NEWS_STALE_AFTER_MINUTES=27*60;

export interface FeedFreshness {
  lastRun:IngestionStatus|null;
  stale:boolean;
  minutesSinceRun:number|null;
}

export function freshness(run:IngestionStatus|null,now:Date):FeedFreshness{
  if(!run?.completedAt)return {lastRun:run,stale:true,minutesSinceRun:null};
  const minutes=Math.round((now.getTime()-new Date(run.completedAt).getTime())/60_000);
  return {lastRun:run,stale:minutes>NEWS_STALE_AFTER_MINUTES,minutesSinceRun:minutes};
}

export interface ThreatDashboard {
  index:ThreatIndexResult|null;
  history:ThreatSnapshotPoint[];
  feeds:FeedFreshness;
  exposure:ExposureMetric[];
  tagger:ActiveTagger;
  error:string|null;
}

export async function loadThreatDashboard(now=new Date()):Promise<ThreatDashboard>{
  const tagger=activeTagger();
  const asOf=now.toISOString();
  const since=new Date(now.getTime()-THREAT_INDEX_CONFIG.windowDays*DAY_MS).toISOString();
  const exposurePromise=getFredHistoriesCached(EXPOSURE_METRICS.map((metric)=>metric.symbol),new Date(now.getTime()-400*DAY_MS).toISOString().slice(0,10))
    .then((result)=>EXPOSURE_METRICS.map((definition)=>buildExposureMetric(definition,result.histories.get(definition.symbol),now)));
  try{
    const [stories,unclassified,history,run,exposure]=await Promise.all([
      cachedClassifiedStories(tagger.version,dayIso(since)),
      cachedUnclassifiedCount(tagger.version,bucketIso(since),bucketIso(asOf)),
      listThreatSnapshots(THREAT_INDEX_CONFIG.version,tagger.version,new Date(now.getTime()-30*DAY_MS).toISOString()),
      cachedLatestRun("news"),
      exposurePromise,
    ]);
    return {index:computeThreatIndex(stories,{asOf,unclassifiedInWindow:unclassified}),history,feeds:freshness(run,now),exposure,tagger,error:null};
  }catch(error){
    const exposure=await exposurePromise.catch(()=>EXPOSURE_METRICS.map((definition)=>buildExposureMetric(definition,undefined,now)));
    return {index:null,history:[],feeds:freshness(null,now),exposure,tagger,error:temporarilyDown("The threat index",error)};
  }
}

export interface ThreatPosture {
  index:ThreatIndexResult|null;
  feeds:FeedFreshness;
  error:string|null;
}

/** The live index without the economic exposure series, for summary panels. */
export async function loadThreatPosture(now=new Date()):Promise<ThreatPosture>{
  const tagger=activeTagger();
  const asOf=now.toISOString();
  const since=new Date(now.getTime()-THREAT_INDEX_CONFIG.windowDays*DAY_MS).toISOString();
  try{
    const [stories,unclassified,run]=await Promise.all([
      cachedClassifiedStories(tagger.version,dayIso(since)),
      cachedUnclassifiedCount(tagger.version,bucketIso(since),bucketIso(asOf)),
      cachedLatestRun("news"),
    ]);
    return {index:computeThreatIndex(stories,{asOf,unclassifiedInWindow:unclassified}),feeds:freshness(run,now),error:null};
  }catch(error){
    return {index:null,feeds:freshness(null,now),error:temporarilyDown("The threat index",error)};
  }
}

export interface NewsDesk {
  rows:NewsDeskRow[];
  /** Every relevant story in the window, one per headline, for the header's counts and day chart; `rows` holds only
   *  the newest NEWS_DESK_LIMIT. Null when the counts could not be read (the header then counts `rows`). */
  volume:DeskVolumeRow[]|null;
  feeds:FeedFreshness;
  tagger:ActiveTagger;
  error:string|null;
}

/** The News desk. relevantOnly lists threat signals only; withLaunches (with relevantOnly) adds frontier AI lab launches,
 *  which carry no threat signal and never reach the threat index. */
export async function loadNewsDeskData(now=new Date(),{relevantOnly=false,withLaunches=false}:{relevantOnly?:boolean;withLaunches?:boolean}={}):Promise<NewsDesk>{
  const tagger=activeTagger();
  const since=new Date(now.getTime()-THREAT_INDEX_CONFIG.windowDays*DAY_MS).toISOString();
  try{
    const [rows,run,volume]=await Promise.all([
      cachedNewsDesk(tagger.version,dayIso(since),NEWS_DESK_LIMIT,relevantOnly,withLaunches),cachedLatestRun("news"),
      relevantOnly?cachedDeskVolume(tagger.version,dayIso(since),withLaunches).catch(()=>null):Promise.resolve(null),
    ]);
    return {rows:oneEach(rows),volume:volume&&oneRowPerStory(volume,(row)=>splitHeadline(row.title,row.sourceName).headline,()=>false),feeds:freshness(run,now),tagger,error:null};
  }catch(error){
    return {rows:[],volume:null,feeds:freshness(null,now),tagger,error:temporarilyDown("News",error)};
  }
}

/** The newest stories of every kind for the home news card (last three days), or an honest error. */
export async function loadLatestNews(limit=40,now=new Date()):Promise<{rows:NewsDeskRow[];feeds:ReturnType<typeof freshness>;error:string|null}>{
  const since=new Date(now.getTime()-3*DAY_MS).toISOString();
  try{
    const [rows,run]=await Promise.all([cachedNewsDesk(activeTagger().version,dayIso(since),limit,false,false),cachedLatestRun("news")]);
    return {rows:oneEach(rows),feeds:freshness(run,now),error:null};
  }catch(error){ return {rows:[],feeds:freshness(null,now),error:temporarilyDown("News",error)}; }
}

/** The home page's row of top headlines: threat-relevant stories and AI-lab launches from the last three days, the
 *  same set the News desk lists, one per publisher. Newest first; the page picks the photo stories from these. */
export async function loadTopHeadlines(limit=40,now=new Date()):Promise<{rows:NewsDeskRow[];error:string|null}>{
  const since=new Date(now.getTime()-3*DAY_MS).toISOString();
  try{ return {rows:oneEach(await cachedNewsDesk(activeTagger().version,dayIso(since),limit,true,true)),error:null}; }
  catch(error){ return {rows:[],error:temporarilyDown("News",error)}; }
}

/** The newest threat-relevant headlines for the home widget: a short list, or an honest error. */
export async function loadThreatHeadlines(limit=5,now=new Date()):Promise<{rows:NewsDeskRow[];error:string|null}>{
  const since=new Date(now.getTime()-THREAT_INDEX_CONFIG.windowDays*DAY_MS).toISOString();
  try{ return {rows:await cachedNewsDesk(activeTagger().version,dayIso(since),limit,true,false),error:null}; }
  catch(error){ return {rows:[],error:temporarilyDown("News",error)}; }
}

/** One story for its own page, with its classification under the active tagger. */
/** The stories behind index contributions, by id, for the Threat page's cards. Missing stories are left out. */
export async function loadStoriesById(ids:readonly string[]):Promise<NewsDeskRow[]>{
  try{ return await cachedNewsStories(activeTagger().version,[...ids].sort()); }catch{ return []; }
}

export async function loadStory(id:string):Promise<{row:NewsDeskRow|null;tagger:ActiveTagger;error:string|null}>{
  const tagger=activeTagger();
  try{return {row:await cachedNewsStory(tagger.version,id),tagger,error:null};}
  catch(error){return {row:null,tagger,error:temporarilyDown("This story",error)};}
}
