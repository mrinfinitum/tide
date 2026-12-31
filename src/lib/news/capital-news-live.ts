import "server-only";
import {cachedHeadlinesLike,dayIso} from "@/lib/data/cached-reads";
import type {NewsDeskRow} from "@/lib/data/repositories/news";
import {loadStoriesById} from "@/lib/threat/live";
import {CAPITAL_PATTERNS,pickCapitalStories} from "./capital-news";
import {temporarilyDown} from "@/lib/data/public-error";

const WINDOW_DAYS=7;
const CANDIDATES=300;

export interface CapitalNews{rows:NewsDeskRow[];error:string|null}

/** The newest stored stories about AI spending and financing from the last week, as news-desk rows for story
 *  cards. Both reads are shared cached copies, so a page view does not read the database. */
export async function loadCapitalNews(now=new Date(),limit=6):Promise<CapitalNews>{
  try{
    const since=dayIso(new Date(now.getTime()-WINDOW_DAYS*86_400_000).toISOString());
    const candidates=await cachedHeadlinesLike(CAPITAL_PATTERNS,since,CANDIDATES);
    const picked=pickCapitalStories(candidates.filter((story)=>story.availableAt<=now.toISOString()),limit);
    const byId=new Map((await loadStoriesById(picked.map((story)=>story.id))).map((row)=>[row.id,row]));
    return {rows:picked.flatMap((story)=>byId.get(story.id)??[]),error:null};
  }catch(error){
    return {rows:[],error:temporarilyDown("News",error)};
  }
}
