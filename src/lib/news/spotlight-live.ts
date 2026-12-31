import "server-only";
import {cachedHeadlinesLike} from "@/lib/data/cached-reads";
import type {NewsDeskRow} from "@/lib/data/repositories/news";
import {loadStoriesById} from "@/lib/threat/live";
import {spotlightHeadlines,type Spotlight} from "./spotlight";
import {temporarilyDown} from "@/lib/data/public-error";

const CANDIDATES=400;

export interface SpotlightNews{rows:NewsDeskRow[];error:string|null}

/** The stored stories that cover a spotlight, as news-desk rows. Only stories already available at `now` count. */
export async function loadSpotlightNews(spotlight:Spotlight,now=new Date(),limit=6):Promise<SpotlightNews>{
  try{
    const since=`${spotlight.since}T00:00:00.000Z`;
    const candidates=await cachedHeadlinesLike(spotlight.likePatterns,since,CANDIDATES);
    const picked=spotlightHeadlines(spotlight,candidates,limit);
    const byId=new Map((await loadStoriesById(picked.map((story)=>story.id))).map((row)=>[row.id,row]));
    return {rows:picked.flatMap((story)=>byId.get(story.id)??[]),error:null};
  }catch(error){
    return {rows:[],error:temporarilyDown("News",error)};
  }
}
