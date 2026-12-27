// Pure helpers for an entity's own page: which stored headlines name it, and how many per week.
import {matchEntities,type TrackedStory} from "./entities";

/** imageUrl is the publisher's own picture from its feed or article page, if one was stored; most stories have none. */
export interface EntityStory extends TrackedStory {summary:string|null;imageUrl?:string|null}

/** Keeps stories that really name the entity (aliases and exclusions, as the tracker counts them),
 *  drops syndicated copies of the same headline, and sorts newest first. */
export function storiesNaming(slug:string,stories:readonly EntityStory[]):EntityStory[]{
  const seen=new Set<string>();
  return [...stories].sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt)).filter((story)=>{
    if(!matchEntities(story.title,story.summary).includes(slug))return false;
    const key=story.title.toLowerCase().replace(/\s+-\s+[^-]+$/,"").replace(/[^a-z0-9]+/g," ").trim();
    if(seen.has(key))return false;
    seen.add(key);return true;
  });
}

/** Mentions per bucket of `bucketDays` days, oldest first, for the `buckets` buckets ending at `asOf`
 *  (the last bucket ends now). Stories outside that span are ignored. */
export function countsPer(stories:readonly {publishedAt:string}[],asOf:string,bucketDays:number,buckets:number):{start:string;count:number}[]{
  const end=Date.parse(asOf);
  const size=bucketDays*86_400_000;
  const out=Array.from({length:buckets},(_,i)=>({start:new Date(end-(buckets-i)*size).toISOString().slice(0,10),count:0}));
  for(const story of stories){
    const age=end-Date.parse(story.publishedAt);
    if(age<0)continue;
    const index=buckets-1-Math.floor(age/size);
    if(index>=0)out[index].count++;
  }
  return out;
}

/** How to chart mentions when headlines have only been collected since `collectedFrom`: daily bars for the
 *  first three weeks of collection (at least a week of them), weekly bars after, never past `maxDays`. */
export function chartBuckets(collectedFrom:string|null,asOf:string,maxDays:number):{bucketDays:1|7;buckets:number}{
  const days=collectedFrom?Math.max(1,Math.ceil((Date.parse(asOf)-Date.parse(collectedFrom))/86_400_000)):maxDays;
  const span=Math.min(days,maxDays);
  return span<=21?{bucketDays:1,buckets:Math.max(7,span)}:{bucketDays:7,buckets:Math.ceil(span/7)};
}

/** Groups stories by UTC day, newest day first, for a dated list. */
export function byDay<T extends {publishedAt:string}>(stories:readonly T[]):{day:string;stories:T[]}[]{
  const days=new Map<string,T[]>();
  for(const story of stories){const day=story.publishedAt.slice(0,10);if(!days.has(day))days.set(day,[]);days.get(day)!.push(story);}
  return [...days.entries()].sort(([a],[b])=>b.localeCompare(a)).map(([day,list])=>({day,stories:list}));
}

export interface NewsDay<T>{day:string;shown:T[];more:T[]}
export interface NewsSections<T>{recent:NewsDay<T>[];older:NewsDay<T>[];olderCount:number}
/** The page's news list in two parts, newest first: the last `recentDays` days before the newest story, each day
 *  showing at most `perDay` headlines with the rest folded under it, then every older day behind one control. */
export function newsSections<T extends {publishedAt:string}>(stories:readonly T[],{recentDays=7,perDay=8}:{recentDays?:number;perDay?:number}={}):NewsSections<T>{
  const days=byDay(stories);
  if(days.length===0)return {recent:[],older:[],olderCount:0};
  const cutoff=new Date(Date.parse(`${days[0].day}T00:00:00Z`)-(recentDays-1)*86_400_000).toISOString().slice(0,10);
  const fold=(day:{day:string;stories:T[]})=>({day:day.day,shown:day.stories.slice(0,perDay),more:day.stories.slice(perDay)});
  const older=days.filter((d)=>d.day<cutoff).map(fold);
  return {recent:days.filter((d)=>d.day>=cutoff).map(fold),older,olderCount:older.reduce((n,d)=>n+d.shown.length+d.more.length,0)};
}

/** Which story leads a day: the newest one that has a picture (`pictured` says which do), else the newest of all.
 *  The rest keep their order. A picture never pulls a story from the folded list into the lead. */
export function leadStory<T>(stories:readonly T[],pictured:(story:T)=>boolean):{lead:T|null;rest:T[]}{
  if(stories.length===0)return {lead:null,rest:[]};
  const index=Math.max(0,stories.findIndex(pictured));
  return {lead:stories[index],rest:stories.filter((_,i)=>i!==index)};
}
