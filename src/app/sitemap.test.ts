import {describe,expect,it} from "vitest";
import sitemap from "./sitemap";

describe("sitemap",()=>{
  const urls=sitemap().map((entry)=>entry.url);

  it("lists no In focus pages, which were retired",()=>{
    expect(urls.filter((url)=>url.includes("/news/in-focus"))).toEqual([]);
  });

  it("never lists news story pages, which are kept out of search",()=>{
    expect(urls.filter((url)=>/\/news\/[^/]+$/.test(url))).toEqual([]);
  });

  it("lists each address once",()=>{
    expect(new Set(urls).size).toBe(urls.length);
  });
});
