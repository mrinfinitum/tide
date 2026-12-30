// "In focus" spotlights for the News desk and the Threat page: a short, sourced explainer on one developing story,
// with the stored stories that cover it. Editorial context only: a spotlight never feeds the Threat Index, whose
// score comes from the tagger alone. Every claim carries its sources and dates. "Reported" needs a primary source (the
// company or the document itself) or at least two independent publishers; anything resting on one unrepeated demo is
// "unverified", however many outlets repeat it. Social posts and aggregator accounts are never sources. Pure.

import {headlineKey} from "@/lib/energy/headlines";
import {citationProblem,type Citation,type Confirmation} from "@/lib/sources/citations";
import type {ThreatCategory} from "@/lib/threat/taxonomy";

export type ClaimStatus=Confirmation;

export type SpotlightSource=Citation;

export interface SpotlightClaim{text:string;status:ClaimStatus;sources:readonly SpotlightSource[]}

export interface Spotlight{
  slug:string;
  eyebrow:string;
  title:string;
  lede:string;
  /** The threat category it sits under on the Threat page; context only, it changes no score. */
  category?:ThreatCategory;
  /** The label shown beside the eyebrow when the story sits under no threat category. */
  topic?:string;
  claims:SpotlightClaim[];
  /** Tracker slugs of the companies and people the story is about; its page links to each one's Tracker page. */
  entities?:readonly string[];
  /** Coverage counts from this date (YYYY-MM-DD), so the cards stay on the story as it ages out of the 7-day desk. */
  since:string;
  /** ILIKE patterns that fetch candidate stories (title or summary); `headline` then decides on the title. */
  likePatterns:readonly string[];
  headline:RegExp;
  /** Headlines that match without being about the story. */
  noise?:RegExp;
  /** When the claims were last checked against their sources. */
  checkedAt:string;
}

export interface SpotlightHeadlineInput{id:string;title:string;publishedAt:string}

/** Stories whose headline is about the spotlight, newest first, one per headline, at most `limit`. */
export function spotlightHeadlines<T extends SpotlightHeadlineInput>(spotlight:Spotlight,rows:readonly T[],limit=6):T[]{
  const seen=new Set<string>();
  return rows.filter((row)=>row.publishedAt.slice(0,10)>=spotlight.since&&spotlight.headline.test(row.title)&&!spotlight.noise?.test(row.title))
    .toSorted((a,b)=>b.publishedAt.localeCompare(a.publishedAt))
    .filter((row)=>{const key=headlineKey(row.title);if(seen.has(key))return false;seen.add(key);return true;})
    .slice(0,limit);
}

/** The page that shows one spotlight in full, with its claims, sources and coverage. */
export const spotlightHref=(slug:string)=>`/news/in-focus/${slug}`;
/** The label beside the eyebrow: the threat category's, or the spotlight's own topic. */
export const spotlightTopic=(spotlight:Spotlight,labels:Record<ThreatCategory,{label:string}>)=>spotlight.category?labels[spotlight.category].label:spotlight.topic??"";

/** How many claims are reported and how many only claimed, for the spotlight's summary line. */
export function claimCounts(spotlight:Spotlight):Record<ClaimStatus,number>{
  return {reported:spotlight.claims.filter((claim)=>claim.status==="reported").length,unverified:spotlight.claims.filter((claim)=>claim.status==="unverified").length};
}

/** Why a claim falls short of the site's sourcing bar, or null when it meets it. */
export const claimProblem=(claim:SpotlightClaim,checkedAt:string)=>citationProblem(claim.sources,claim.status,checkedAt);
