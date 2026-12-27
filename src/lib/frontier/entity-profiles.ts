// Public profiles for tracked entities, built by scripts/fetch-entity-profiles.ts from Wikipedia, Wikidata and
// Wikimedia Commons. Every field keeps its source; nothing here is written by hand.
import data from "./entity-profiles.json";
import {galleryImageAllowed} from "@/lib/content/sexual-content";

export interface ProfileMedia {file:string;sourcePage:string;license:string;licenseUrl:string|null;artist:string;caption:string;retrievedAt:string}
export interface ProfileImage extends ProfileMedia {src:string;width:number;height:number}
export interface ProfileVideo extends ProfileMedia {url:string;mime:string;poster:string|null;durationSeconds:number|null}
export interface EntityProfile {
  slug:string; wikidata:string; description:string|null;
  summary:{text:string;title:string;url:string;license:string;licenseUrl:string;retrievedAt:string;sha256:string}|null;
  facts:{label:string;value:string;property:string}[]; website:string|null; commonsCategory:string|null;
  images:ProfileImage[]; videos:ProfileVideo[]; retrievedAt:string;
}

const PROFILES=(data as unknown as {profiles:Record<string,EntityProfile>}).profiles;

/** An entity's profile. Pictures that fail the shared content check are dropped here too, so one that slipped into
 *  the generated file is never shown. */
export function entityProfile(slug:string):EntityProfile|undefined{
  const profile=PROFILES[slug];
  if(!profile)return undefined;
  return {...profile,images:profile.images.filter((image)=>galleryImageAllowed(slug,image)),videos:profile.videos.filter((video)=>galleryImageAllowed(slug,video))};
}
