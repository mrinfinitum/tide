import "server-only";
import {bucketIso,cachedHeadlinesLike,cachedLatestRun} from "@/lib/data/cached-reads";
import type {NewsDeskRow} from "@/lib/data/repositories/news";
import {freshness,loadStoriesById,type FeedFreshness} from "@/lib/threat/live";
import {ENERGY_LIKE_PATTERNS,energyHeadlines} from "./headlines";

/** How far back the Energy page looks for headlines. */
export const ENERGY_NEWS_DAYS=14;
const CANDIDATES=600;

export interface EnergyNews{rows:NewsDeskRow[];feeds:FeedFreshness;error:string|null}

/** The newest energy stories, as news-desk rows for the story cards. Only stories already available at `now` count. */
export async function loadEnergyNews(now=new Date(),limit=6):Promise<EnergyNews>{
  const since=new Date(now.getTime()-ENERGY_NEWS_DAYS*86_400_000).toISOString();
  try{
    const [candidates,run]=await Promise.all([cachedHeadlinesLike(ENERGY_LIKE_PATTERNS,bucketIso(since),bucketIso(now.toISOString()),CANDIDATES),cachedLatestRun("news")]);
    const picked=energyHeadlines(candidates,limit);
    const byId=new Map((await loadStoriesById(picked.map((story)=>story.id))).map((row)=>[row.id,row]));
    return {rows:picked.flatMap((story)=>byId.get(story.id)??[]),feeds:freshness(run,now),error:null};
  }catch(error){
    return {rows:[],feeds:freshness(null,now),error:error instanceof Error?error.message:"News is unavailable"};
  }
}
