import {describe,expect,it} from "vitest";
import {absoluteUrl} from "@/lib/frontier/site";
import {spotlightHref} from "@/lib/news/spotlight";
import {SPOTLIGHTS} from "@/lib/news/spotlights";
import sitemap from "./sitemap";

describe("sitemap",()=>{
  const urls=sitemap().map((entry)=>entry.url);

  it("lists every hand-written In focus story",()=>{
    for(const spotlight of SPOTLIGHTS)expect(urls).toContain(absoluteUrl(spotlightHref(spotlight.slug)));
  });

  it("never lists news story pages, which are kept out of search",()=>{
    expect(urls.filter((url)=>/\/news\/(?!in-focus\/)[^/]+$/.test(url))).toEqual([]);
  });

  it("lists each address once",()=>{
    expect(new Set(urls).size).toBe(urls.length);
  });
});
