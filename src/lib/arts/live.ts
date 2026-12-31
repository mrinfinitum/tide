import "server-only";
import {cachedHeadlinesInWindow,cachedLatestRun} from "@/lib/data/cached-reads";
import type {NewsDeskRow} from "@/lib/data/repositories/news";
import {freshness,loadStoriesById,type FeedFreshness} from "@/lib/threat/live";
import {ARTS_LIKE_PATTERNS,artsHeadlines} from "./headlines";
import {temporarilyDown} from "@/lib/data/public-error";

/** How far back the Arts page looks for headlines. */
export const ARTS_NEWS_DAYS=14;
const CANDIDATES=600;

export interface ArtsNews{rows:NewsDeskRow[];feeds:FeedFreshness;error:string|null}

/** The newest arts stories, as news-desk rows for the story cards. Only stories already available at `now` count. */
export async function loadArtsNews(now=new Date(),limit=6):Promise<ArtsNews>{
  const since=new Date(now.getTime()-ARTS_NEWS_DAYS*86_400_000).toISOString();
  try{
    const [candidates,run]=await Promise.all([cachedHeadlinesInWindow(ARTS_LIKE_PATTERNS,ARTS_NEWS_DAYS,CANDIDATES),cachedLatestRun("news")]);
    const picked=artsHeadlines(candidates.filter((story)=>story.publishedAt>=since),limit);
    const byId=new Map((await loadStoriesById(picked.map((story)=>story.id))).map((row)=>[row.id,row]));
    return {rows:picked.flatMap((story)=>byId.get(story.id)??[]),feeds:freshness(run,now),error:null};
  }catch(error){
    return {rows:[],feeds:freshness(null,now),error:temporarilyDown("News",error)};
  }
}
