import {describe,expect,it} from "vitest";
import {normalize,recordsSearchHref,scoreItem,searchSite,type SearchItem} from "./site-search";
import {buildSearchIndex} from "./site-search-index";
import {SITE_PAGES} from "./site-pages";
import {ENTITIES} from "./entities";
import {latestRecords} from "./records";

const item=(title:string,kind:SearchItem["kind"]="Tracker",extra:Partial<SearchItem>={}):SearchItem=>({kind,title,sub:"",href:`/${normalize(title).replace(/ /g,"-")}`,...extra});

describe("normalize",()=>{
  it("lowers case, drops accents and turns punctuation into spaces",()=>{
    expect(normalize("  Gödel's GPT-4o!  ")).toBe("godel s gpt 4o");
  });
});

describe("scoreItem",()=>{
  it("needs every word of the query, each as a whole word or a word's start",()=>{
    expect(scoreItem(item("Sam Altman"),"alt")).toBeGreaterThan(0);
    expect(scoreItem(item("Sam Altman"),"sam alt")).toBeGreaterThan(0);
    expect(scoreItem(item("Sam Altman"),"tman")).toBe(0);
    expect(scoreItem(item("Sam Altman"),"sam musk")).toBe(0);
    expect(scoreItem(item("Sam Altman"),"   ")).toBe(0);
  });
  it("ranks a title that starts with the query above one that only contains a word starting with it",()=>{
    expect(scoreItem(item("Nvidia"),"nv")).toBeGreaterThan(scoreItem(item("AI chips from Nvidia"),"nv"));
  });
  it("finds an item by its hidden keys, below any title match",()=>{
    const byKey=item("OpenAI","Tracker",{keys:"ChatGPT"});
    expect(scoreItem(byKey,"chatg")).toBeGreaterThan(0);
    expect(scoreItem(byKey,"chatg")).toBeLessThan(scoreItem(item("ChatGPT"),"chatg"));
  });
});

describe("searchSite",()=>{
  const items=[item("Records","Page"),item("Record breakers","Article"),item("Recursive self-improvement","Scenario"),item("Tesla")];
  it("returns matches best first, shorter titles first among equals, and stops at the limit",()=>{
    expect(searchSite(items,"rec").map((hit)=>hit.title)).toEqual(["Records","Record breakers","Recursive self-improvement"]);
    expect(searchSite(items,"rec",2)).toHaveLength(2);
    expect(searchSite(items,"zzz")).toEqual([]);
  });
});

describe("recordsSearchHref",()=>{
  it("links the full records search, encoded and capped at 80 characters",()=>{
    expect(recordsSearchHref(" agent & tools ")).toBe("/records?q=agent%20%26%20tools#list");
    expect(decodeURIComponent(recordsSearchHref("x".repeat(200)).slice(11,-5))).toHaveLength(80);
  });
});

describe("buildSearchIndex",()=>{
  const index=buildSearchIndex();
  it("holds every page, every Tracker name and every record",()=>{
    for(const page of SITE_PAGES)expect(index.some((entry)=>entry.kind==="Page"&&entry.href===page.path)).toBe(true);
    for(const entity of ENTITIES)expect(index.some((entry)=>entry.href===`/tracker/${entity.slug}`)).toBe(true);
    for(const {record} of latestRecords())expect(index.some((entry)=>entry.href===`/records/${record.id}`)).toBe(true);
  });
  it("labels 2045 scenarios as scenarios, never as records",()=>{
    for(const {record} of latestRecords()){
      const entry=index.find((candidate)=>candidate.href===`/records/${record.id}`)!;
      expect(entry.kind).toBe(record.status==="scenario-2045"?"Scenario":"Record");
    }
  });
  it("marks only off-site links as external, and every internal link starts with /",()=>{
    for(const entry of index){
      expect(entry.external===true).toBe(entry.href.startsWith("https://"));
      if(!entry.external)expect(entry.href.startsWith("/")).toBe(true);
    }
  });
  it("finds a record by its id",()=>{
    const first=latestRecords()[0].record;
    expect(searchSite(index,first.id)[0].href).toBe(`/records/${first.id}`);
  });
});
