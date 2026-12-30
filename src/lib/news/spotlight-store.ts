import "server-only";
import {cachedApprovedDrafts} from "@/lib/data/cached-reads";
import type {Spotlight} from "./spotlight";
import {draftSpotlight} from "./spotlight-draft";
import {NEWS_SPOTLIGHTS,findSpotlight} from "./spotlights";

// The "In focus" stories the site shows: the hand-written ones in spotlights.ts and, once the daily drafts are switched
// on, the drafts an editor approved. Until then nothing here touches the database.

/** SPOTLIGHT_DRAFTS_ENABLED=1 turns on the daily drafting job and the approved drafts on the site. Needs the
 *  spotlight_drafts table (migration 202612300028). */
export const spotlightDraftsEnabled=()=>process.env.SPOTLIGHT_DRAFTS_ENABLED==="1";

const APPROVED_SHOWN=12;

async function approvedSpotlights():Promise<Spotlight[]>{
  if(!spotlightDraftsEnabled())return [];
  try{return (await cachedApprovedDrafts(APPROVED_SHOWN)).map(draftSpotlight);}
  catch{return [];}
}

/** The News desk's "In focus" cards: approved drafts first (newest approval first), then the hand-written ones. */
export async function loadNewsSpotlights():Promise<Spotlight[]>{
  const approved=await approvedSpotlights();
  const slugs=new Set(approved.map((s)=>s.slug));
  return [...approved,...NEWS_SPOTLIGHTS.filter((s)=>!slugs.has(s.slug))];
}

/** One spotlight by its address: a hand-written one, or an approved draft. */
export async function loadSpotlight(slug:string):Promise<Spotlight|undefined>{
  return findSpotlight(slug)??(await approvedSpotlights()).find((s)=>s.slug===slug);
}
