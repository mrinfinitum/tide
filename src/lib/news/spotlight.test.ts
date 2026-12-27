import {describe,expect,it} from "vitest";
import {claimCounts,claimProblem,spotlightHeadlines,type Spotlight} from "./spotlight";
import {SPOTLIGHTS,AI_EXPOSURE} from "./spotlights";

const fixture:Spotlight={
  slug:"test",eyebrow:"In focus",title:"Test",lede:"",category:"surveillance_tracking",since:"2026-12-10",checkedAt:"2026-12-27",
  likePatterns:["%lip%"],headline:/\blip[- ]?read/i,noise:/\blip balm\b/i,
  claims:[
    {text:"A",status:"reported",sources:[{name:"X",url:"https://example.com/a",publishedAt:"2026-12-17",primary:true}]},
    {text:"B",status:"unverified",sources:[{name:"Y",url:"https://example.com/b",publishedAt:"2026-12-18"}]},
    {text:"C",status:"unverified",sources:[{name:"Z",url:"https://example.com/c",publishedAt:"2026-12-19"}]},
  ],
};

const row=(id:string,title:string,publishedAt:string)=>({id,title,publishedAt});

describe("spotlightHeadlines",()=>{
  it("keeps matching stories since the start date, newest first",()=>{
    const rows=[row("1","AI can lip-read silent video","2026-12-17T10:00:00Z"),row("2","Lip reading model goes viral","2026-12-20T10:00:00Z"),row("3","Lip-reading demo from last month","2026-11-30T10:00:00Z"),row("4","Unrelated AI story","2026-12-21T10:00:00Z")];
    expect(spotlightHeadlines(fixture,rows).map((r)=>r.id)).toEqual(["2","1"]);
  });
  it("drops noise and syndicated copies of the same headline",()=>{
    const rows=[row("1","AI can lip-read silent video - Axios","2026-12-17T10:00:00Z"),row("2","AI can lip-read silent video - Yahoo","2026-12-17T11:00:00Z"),row("3","Lip reading and lip balm","2026-12-18T10:00:00Z")];
    expect(spotlightHeadlines(fixture,rows).map((r)=>r.id)).toEqual(["2"]);
  });
  it("respects the limit",()=>{
    const rows=Array.from({length:9},(_,i)=>row(String(i),`Lip reading story ${i}`,`2026-12-${String(11+i).padStart(2,"0")}T10:00:00Z`));
    expect(spotlightHeadlines(fixture,rows,4)).toHaveLength(4);
  });
});

describe("claimCounts",()=>{
  it("counts reported and unverified claims",()=>expect(claimCounts(fixture)).toEqual({reported:1,unverified:2}));
});

describe("AI exposure spotlight",()=>{
  it("is listed",()=>expect(SPOTLIGHTS).toContain(AI_EXPOSURE));
  it("meets the sourcing bar on every claim",()=>{
    for(const claim of AI_EXPOSURE.claims)expect(claimProblem(claim,AI_EXPOSURE.checkedAt),claim.text).toBeNull();
  });
  it("matches the stored coverage and skips price comparisons",()=>{
    const titles=["Shredded documents and silent conversations: Inside AI's age of exposure","New Privacy Nightmare: AI That Can Read Shredded Documents - Magzter","OpenAI’s GPT-6.3 Astra video privacy safeguards drop to 79.2 per cent - TechGig","Hundreds of Shredded Epstein Documents Reassembled Using AI"];
    for(const title of titles)expect(AI_EXPOSURE.headline.test(title)&&!AI_EXPOSURE.noise?.test(title)).toBe(true);
    const skip=["Gemini Helium vs GPT-6.3 Astra: $1.20 vs $2.28 a Task - OrcaRouter","ChatGPT Financial Services Gets GPT-6.3 Astra: What Changed - OrcaRouter","Using AI Every Day? These 8 Privacy Tips Can Help Keep Your Data Safe","🤖 Is privacy officially DEAD? It read their lips - X"];
    for(const title of skip)expect(AI_EXPOSURE.headline.test(title)&&!AI_EXPOSURE.noise?.test(title)).toBe(false);
  });
});

