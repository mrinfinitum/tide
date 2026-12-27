import {describe,expect,it} from "vitest";
import {ENTITIES} from "@/lib/frontier/entities";
import {citationProblem} from "@/lib/sources/citations";
import {ARTS_CHECKED_AT,ARTS_ENTITIES,ARTS_KINDS,ARTS_TOOLS,toolsOfKind} from "./tools";
import {artsHeadlines,isArtsHeadline} from "./headlines";

describe("arts tools",()=>{
  it("each has a unique key, a tracked entity and a kind with tools",()=>{
    const slugs=new Set(ENTITIES.map((entity)=>entity.slug));
    expect(new Set(ARTS_TOOLS.map((tool)=>tool.key)).size).toBe(ARTS_TOOLS.length);
    for(const tool of ARTS_TOOLS)expect(slugs.has(tool.entity),tool.key).toBe(true);
    for(const kind of ARTS_KINDS)expect(toolsOfKind(kind.key).length,kind.key).toBeGreaterThan(0);
  });
  it("links each live tool to its maker's public examples over https, and a closed one to no examples",()=>{
    for(const tool of ARTS_TOOLS){
      if(tool.discontinued){expect(tool.examples,tool.key).toBeUndefined();continue;}
      expect(tool.examples?.url,tool.key).toMatch(/^https:\/\//);
    }
  });
  it("cites every listing and shutdown to a primary source dated no later than the check",()=>{
    const cited=ARTS_TOOLS.flatMap((tool)=>[tool.listing?.source,tool.discontinued?.source].filter((source)=>source!==undefined));
    expect(cited.length).toBeGreaterThanOrEqual(4);
    for(const source of cited){
      expect(source.primary,source.url).toBe(true);
      expect(citationProblem([source],"reported",ARTS_CHECKED_AT),source.url).toBeNull();
    }
  });
  it("shows Sora as discontinued and Adobe, Kuaishou and Alphabet with their tickers",()=>{
    const by=(key:string)=>ARTS_TOOLS.find((tool)=>tool.key===key)!;
    expect(by("sora").discontinued?.text).toMatch(/26 April 2026.*24 September 2026/);
    expect([by("firefly"),by("kling"),by("veo")].map((tool)=>tool.listing?.ticker)).toEqual(["ADBE","01024","GOOGL"]);
  });
  it("draws headlines from the tools' own entities, not the big labs",()=>{
    expect(ARTS_ENTITIES).toContain("midjourney");
    expect(ARTS_ENTITIES).toContain("adobe-firefly");
    expect(ARTS_ENTITIES).not.toContain("google");
    expect(ARTS_ENTITIES).not.toContain("openai");
  });
});

describe("arts headlines",()=>{
  it("keeps stories about the tools, Veo and Sora, and AI in the arts",()=>{
    for(const title of [
      "Runway Gen-5 and Kling 3 race Midjourney video",
      "Adobe Firefly adds video model partners",
      "Google's Veo 4 adds longer clips",
      "OpenAI shuts down Sora app",
      "Record labels sue over AI-generated songs",
      "Hollywood actors push back on AI likeness deals",
      "Suno signs label deal",
    ])expect(isArtsHeadline(title),title).toBe(true);
  });
  it("drops stories that only share a word",()=>{
    for(const title of [
      "Planes queue on the runway at JFK",
      "Startup extends its cash runway",
      "Google earnings beat estimates",
      "Nvidia ships new data-center chips",
    ])expect(isArtsHeadline(title),title).toBe(false);
  });
  it("orders newest first, drops syndicated copies and caps the count",()=>{
    const rows=[
      {id:"a",title:"Suno signs label deal - Reuters",publishedAt:"2026-12-01T10:00:00Z"},
      {id:"b",title:"Suno signs label deal - Yahoo",publishedAt:"2026-12-01T11:00:00Z"},
      {id:"c",title:"Udio settles with labels",publishedAt:"2026-12-02T09:00:00Z"},
      {id:"d",title:"Nvidia ships chips",publishedAt:"2026-12-03T09:00:00Z"},
    ];
    expect(artsHeadlines(rows).map((row)=>row.id)).toEqual(["c","b"]);
    expect(artsHeadlines(rows,1).map((row)=>row.id)).toEqual(["c"]);
  });
});
