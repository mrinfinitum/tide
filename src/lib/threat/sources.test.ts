import {describe,expect,it} from "vitest";
import {NEWS_SOURCES,SCORED_SOURCES,UNSCORED_SOURCE_SLUGS} from "./sources";

describe("news sources",()=>{
  it("keeps the image, video, music, holographic, Terafab and energy feeds out of the Threat index and its source list",()=>{
    expect(UNSCORED_SOURCE_SLUGS).toEqual(["variety-ai","billboard-ai","google-news-media-models","google-news-holographic","google-news-terafab","eia-today-in-energy","google-news-ai-power","google-news-energy-tech"]);
    expect(SCORED_SOURCES.some((source)=>UNSCORED_SOURCE_SLUGS.includes(source.slug))).toBe(false);
    expect(SCORED_SOURCES.length+UNSCORED_SOURCE_SLUGS.length).toBe(NEWS_SOURCES.length);
  });
  it("uses unique slugs",()=>{
    expect(new Set(NEWS_SOURCES.map((source)=>source.slug)).size).toBe(NEWS_SOURCES.length);
  });
});
