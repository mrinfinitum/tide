import {describe,expect,it} from "vitest";
import {ENTITIES} from "@/lib/frontier/entities";
import {ENTITIES_SEARCHED_BY_TOPIC_FEEDS,ENTITY_SEARCHES} from "./entity-searches";
import {NEWS_SOURCES,SCORED_SOURCES,UNSCORED_SOURCE_SLUGS} from "./sources";

describe("news sources",()=>{
  it("keeps the image, video, music, holographic, Terafab and energy feeds out of the Threat index and its source list",()=>{
    expect(UNSCORED_SOURCE_SLUGS.filter((slug)=>!slug.startsWith("entity-"))).toEqual(["variety-ai","billboard-ai","google-news-media-models","google-news-holographic","google-news-terafab","eia-today-in-energy","google-news-ai-power","google-news-energy-tech"]);
    expect(SCORED_SOURCES.some((source)=>UNSCORED_SOURCE_SLUGS.includes(source.slug))).toBe(false);
    expect(SCORED_SOURCES.length+UNSCORED_SOURCE_SLUGS.length).toBe(NEWS_SOURCES.length);
  });
  it("searches for every Tracker entity once, or names the topic feed that already does",()=>{
    const slugs=new Set(NEWS_SOURCES.map((source)=>source.slug));
    for(const entity of ENTITIES){
      const searched=entity.slug in ENTITY_SEARCHES,covered=ENTITIES_SEARCHED_BY_TOPIC_FEEDS[entity.slug];
      expect(searched!==Boolean(covered),entity.slug).toBe(true);
      expect(slugs.has(covered??`entity-${entity.slug}`),entity.slug).toBe(true);
    }
    expect(Object.keys(ENTITY_SEARCHES).every((slug)=>ENTITIES.some((entity)=>entity.slug===slug))).toBe(true);
  });
  it("keeps entity searches out of the Threat index and after every topic feed",()=>{
    const entityFeeds=NEWS_SOURCES.filter((source)=>source.slug.startsWith("entity-"));
    expect(entityFeeds.length).toBe(Object.keys(ENTITY_SEARCHES).length);
    expect(entityFeeds.every((source)=>source.scored===false&&UNSCORED_SOURCE_SLUGS.includes(source.slug))).toBe(true);
    const first=NEWS_SOURCES.findIndex((source)=>source.slug.startsWith("entity-"));
    expect(NEWS_SOURCES.slice(first).every((source)=>source.slug.startsWith("entity-"))).toBe(true);
    const fsd=NEWS_SOURCES.find((source)=>source.slug==="entity-tesla-fsd")!;
    expect(decodeURIComponent(new URL(fsd.url).searchParams.get("q")!)).toBe('Tesla ("Full Self-Driving" OR FSD OR robotaxi OR Cybercab) when:2d');
    expect(NEWS_SOURCES.find((source)=>source.slug==="entity-apple")!.requiresAiMention).toBe(true);
    expect(fsd.requiresAiMention).toBe(false);
  });
  it("uses unique slugs",()=>{
    expect(new Set(NEWS_SOURCES.map((source)=>source.slug)).size).toBe(NEWS_SOURCES.length);
  });
});
