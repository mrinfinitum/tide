import {describe,expect,it} from "vitest";
import {entityBySlug} from "../frontier/entities";
import {FEATURED_ESSAYS,LEAD_STORY_URL,essayDate,essaysBy,leadStory} from "./featured-essays";

describe("featured essays",()=>{
  it("each has a hashed https page, a valid date no later than its retrieval, and a real Tracker entity if it names one",()=>{
    expect(new Set(FEATURED_ESSAYS.map((e)=>e.url)).size).toBe(FEATURED_ESSAYS.length);
    for(const essay of FEATURED_ESSAYS){
      expect(essay.url.startsWith("https://"),essay.title).toBe(true);
      expect(essay.content_hash,essay.title).toMatch(/^[0-9a-f]{64}$/);
      expect(essay.published,essay.title).toMatch(/^\d{4}-\d{2}(-\d{2})?$/);
      expect(Date.parse(essay.published)).toBeLessThanOrEqual(Date.parse(essay.retrieved_at));
      if(essay.entity)expect(entityBySlug(essay.entity)?.name,essay.title).toBe(essay.author);
      expect(essay.summary.length).toBeLessThan(260);
    }
  });
  it("is listed newest first",()=>{
    const dates=FEATURED_ESSAYS.map((e)=>e.published);
    expect([...dates].sort().reverse()).toEqual(dates);
  });
  it("shows a month alone when the page gives no day",()=>{
    expect(essayDate("2026-11")).toBe("Nov 2026");
    expect(essayDate("2026-12-27")).toBe("27 Dec 2026");
  });
  it("picks a lead story that is one of the featured essays",()=>{
    expect(leadStory()?.url).toBe(LEAD_STORY_URL);
  });
  it("finds a person's essays",()=>{
    expect(essaysBy("dario-amodei").map((e)=>e.title)).toContain("The Adolescence of Technology");
    expect(essaysBy("nobody")).toEqual([]);
  });
});
