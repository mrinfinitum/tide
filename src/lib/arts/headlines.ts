// Arts headlines: stored stories about image, video, music and voice generators and about AI in the arts. A story
// counts when its headline names one of the tools' tracker entities, or names Veo or Sora, or is about AI-made art,
// music or film. The SQL patterns only fetch candidates; this decides. Pure: no database access here.

import {matchEntities} from "@/lib/frontier/entities";
import {headlineKey} from "@/lib/energy/headlines";
import {ARTS_ENTITIES} from "./tools";

/** ILIKE patterns that fetch candidate stories (title or summary); artsHeadlines then decides on the title. */
export const ARTS_LIKE_PATTERNS:readonly string[]=[
  "%Midjourney%","%Firefly%","%Black Forest Labs%","%FLUX.%","%Stable Diffusion%","%Stability AI%","%Runway%","%Kling%",
  "%Veo %","%Sora%","%Suno%","%Udio%","%ElevenLabs%","%AI art%","%AI music%","%AI-generated%","%AI generated%",
  "%AI actor%","%AI actress%","%artists%","%musicians%","%Hollywood%",
];

/** Veo and Sora by name, and stories about AI-made art, music and film or about artists and AI. */
export const ARTS_HEADLINE=new RegExp([
  String.raw`\bVeo ?\d`,String.raw`\bGoogle'?s? Veo\b`,String.raw`\bSora\b`,
  String.raw`\bAI[- ]generated (?:art|artwork|images?|music|songs?|films?|movies?|actors?|actress|albums?|bands?|singers?)\b`,
  String.raw`\bAI (?:art|artwork|artists?|music|musicians?|songs?|singers?|actors?|actress|films?|movies?|animation|video generators?|image generators?)\b`,
  String.raw`\b(?:artists|musicians|actors|authors|illustrators|songwriters|record labels|studios|Hollywood)\b.{0,60}\b(?:AI|artificial intelligence)\b`,
  String.raw`\b(?:AI|artificial intelligence)\b.{0,60}\b(?:artists|musicians|actors|illustrators|songwriters|record labels|Hollywood)\b`,
].join("|"),"i");

const ARTS=new Set(ARTS_ENTITIES);

/** True when a headline is about the arts and generative media. */
export function isArtsHeadline(title:string):boolean{
  return ARTS_HEADLINE.test(title)||matchEntities(title).some((slug)=>ARTS.has(slug));
}

export interface ArtsHeadlineInput{id:string;title:string;publishedAt:string}

/** Arts stories, newest first, one per headline (syndicated copies dropped), at most `limit`. */
export function artsHeadlines<T extends ArtsHeadlineInput>(rows:readonly T[],limit=6):T[]{
  const seen=new Set<string>();
  return rows.filter((row)=>isArtsHeadline(row.title))
    .toSorted((a,b)=>b.publishedAt.localeCompare(a.publishedAt))
    .filter((row)=>{const key=headlineKey(row.title);if(seen.has(key))return false;seen.add(key);return true;})
    .slice(0,limit);
}
