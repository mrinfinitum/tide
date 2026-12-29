// Stored news stories about where AI money is going, for the AI capital page. Pure: the database read lives in
// capital-news-live.ts.
import {displayableNewsImage} from "./image-hosts";

/** Headline or summary phrases (SQL ILIKE patterns) that mark a story about AI spending, building or financing. */
export const CAPITAL_PATTERNS=[
  "%data center%","%data centre%","%datacenter%","%capex%","%capital spending%","%capital expenditure%",
  "%Stargate%","%gigawatt%","%AI infrastructure%","%chip plant%","%chip factory%","%hyperscaler%",
  "%funding round%","%valuation%","%IPO%","%billion%",
] as const;

/** A feed summary shorter than this reads as a missing one. */
export const MIN_SUMMARY_CHARS=60;

export interface CapitalCandidate{id:string;title:string;summary:string|null;imageUrl:string|null;publishedAt:string}

const sameStory=(title:string)=>title.toLowerCase().replace(/\s+[-–—|]\s+[^-–—|]+$/,"").replace(/[^a-z0-9]+/g," ").trim();

/**
 * The stories to show as cards: only ones with something to read or see (the publisher's own photo, or a real
 * summary), so no card is a bare headline. Stories with a photo are picked first, then ones with only a summary;
 * the same headline from two outlets counts once. The result is newest first.
 */
export function pickCapitalStories(candidates:readonly CapitalCandidate[],limit:number):CapitalCandidate[]{
  const seen=new Set<string>();
  const usable=[...candidates].sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt)).filter((story)=>{
    const key=sameStory(story.title);
    if(seen.has(key))return false;
    seen.add(key);
    return true;
  });
  const photo=usable.filter((story)=>displayableNewsImage(story.imageUrl)!==null);
  const textOnly=usable.filter((story)=>displayableNewsImage(story.imageUrl)===null&&(story.summary?.trim().length??0)>=MIN_SUMMARY_CHARS);
  return [...photo.slice(0,limit),...textOnly].slice(0,limit).sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt));
}
