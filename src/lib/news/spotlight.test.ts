import {describe,expect,it} from "vitest";
import {claimCounts,claimProblem,spotlightHeadlines,spotlightHref,spotlightTopic,type Spotlight} from "./spotlight";
import {entityBySlug} from "../frontier/entities";
import {SPOTLIGHTS,NEWS_SPOTLIGHTS,AI_EXPOSURE,CYBERCAB_FIRST_DELIVERY,KOREA_AI_FOR_ALL,NVIDIA_FRONTIER_MODELS,PENROSE_CONSCIOUSNESS,findSpotlight} from "./spotlights";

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


describe("South Korea AI for All spotlight",()=>{
  it("is listed first, as the newest",()=>expect(SPOTLIGHTS[0]).toBe(KOREA_AI_FOR_ALL));
  it("meets the sourcing bar on every claim",()=>{
    for(const claim of KOREA_AI_FOR_ALL.claims)expect(claimProblem(claim,KOREA_AI_FOR_ALL.checkedAt),claim.text).toBeNull();
  });
  it("marks the one-wire \"no limits\" plan and the 90% claim unverified",()=>expect(claimCounts(KOREA_AI_FOR_ALL).unverified).toBe(2));
  it("shows its own topic, having no threat category",()=>expect(spotlightTopic(KOREA_AI_FOR_ALL,{} as never)).toBe("AI as a public service"));
  it("matches AI for All coverage and skips other AI news",()=>{
    const hit=(title:string)=>KOREA_AI_FOR_ALL.headline.test(title)&&!KOREA_AI_FOR_ALL.noise?.test(title);
    expect(hit("S. Korea rolls out free govt.-backed AI agents for public use")).toBe(true);
    expect(hit("What is 'AI for All', South Korea's free alternative to ChatGPT?")).toBe(true);
    expect(hit("Kakao's Dr.TalkTalk blocks searches as traffic surges")).toBe(true);
    expect(hit("AI for all: why schools need computing classes")).toBe(false);
    expect(hit("Samsung unveils new AI chip")).toBe(false);
    expect(hit("South Korea launches free AI agents - X")).toBe(false);
  });
});

describe("first Cybercab delivery spotlight",()=>{
  it("is listed",()=>expect(SPOTLIGHTS).toContain(CYBERCAB_FIRST_DELIVERY));
  it("meets the sourcing bar on every claim",()=>{
    for(const claim of CYBERCAB_FIRST_DELIVERY.claims)expect(claimProblem(claim,CYBERCAB_FIRST_DELIVERY.checkedAt),claim.text).toBeNull();
  });
  it("links Tesla, Elon Musk and the robotaxi on the Tracker, each a real Tracker page",()=>{
    expect(CYBERCAB_FIRST_DELIVERY.entities).toEqual(["tesla","elon-musk","tesla-fsd"]);
    for(const slug of CYBERCAB_FIRST_DELIVERY.entities??[])expect(entityBySlug(slug),slug).toBeDefined();
  });
  it("matches Cybercab coverage and skips other Tesla news",()=>{
    const hit=(title:string)=>CYBERCAB_FIRST_DELIVERY.headline.test(title)&&!CYBERCAB_FIRST_DELIVERY.noise?.test(title);
    expect(hit("Tesla delivers its first Cybercab to a private customer")).toBe(true);
    expect(hit("Tesla Robotaxi app blocks rides in Round Rock after Cybercab crash")).toBe(true);
    expect(hit("Tesla Model Y sales slip in Europe")).toBe(false);
    expect(hit("First Cybercab delivered - X")).toBe(false);
  });
});

describe("Nvidia frontier models spotlight",()=>{
  it("is listed",()=>expect(SPOTLIGHTS).toContain(NVIDIA_FRONTIER_MODELS));
  it("meets the sourcing bar on every claim",()=>{
    for(const claim of NVIDIA_FRONTIER_MODELS.claims)expect(claimProblem(claim,NVIDIA_FRONTIER_MODELS.checkedAt),claim.text).toBeNull();
  });
  it("never cites a social post",()=>{
    for(const claim of NVIDIA_FRONTIER_MODELS.claims)for(const source of claim.sources)expect(source.url).not.toMatch(/instagram|threads\.net|x\.com|twitter/);
  });
  it("matches coverage of the plan and skips unrelated Nvidia news",()=>{
    const titles=["Nvidia's Jensen Huang says the company will be a \"frontier AI model company\" - TechSpot","NVIDIA Plans Top-Tier AI Models, Leaves the Specializing to Partners","Nvidia unveils Nemotron 4 Super open models","Nvidia Plans Frontier AI Models, Rivaling Its Customers"];
    for(const title of titles)expect(NVIDIA_FRONTIER_MODELS.headline.test(title)&&!NVIDIA_FRONTIER_MODELS.noise?.test(title),title).toBe(true);
    const skip=["Nvidia stock falls after earnings","GeForce RTX 50-series price hike this week","Huang says Nvidia is building frontier models - X"];
    for(const title of skip)expect(NVIDIA_FRONTIER_MODELS.headline.test(title)&&!NVIDIA_FRONTIER_MODELS.noise?.test(title),title).toBe(false);
  });
});

describe("Penrose consciousness spotlight",()=>{
  it("is listed",()=>expect(SPOTLIGHTS).toContain(PENROSE_CONSCIOUSNESS));
  it("meets the sourcing bar on every claim",()=>{
    for(const claim of PENROSE_CONSCIOUSNESS.claims)expect(claimProblem(claim,PENROSE_CONSCIOUSNESS.checkedAt),claim.text).toBeNull();
  });
  it("marks the contested parts unverified",()=>expect(claimCounts(PENROSE_CONSCIOUSNESS).unverified).toBeGreaterThanOrEqual(2));
  it("shows its own topic, having no threat category",()=>expect(spotlightTopic(PENROSE_CONSCIOUSNESS,{} as never)).toBe("Can machines think?"));
  it("matches coverage and skips unrelated quantum news",()=>{
    for(const title of ["Penrose's theory of consciousness supported by new quantum evidence","Is consciousness quantum? New microtubule study","Orch OR gets a second look"])expect(PENROSE_CONSCIOUSNESS.headline.test(title),title).toBe(true);
    for(const title of ["Google unveils new quantum computing chip","IBM quantum roadmap for 2027"])expect(PENROSE_CONSCIOUSNESS.headline.test(title),title).toBe(false);
  });
});

describe("spotlight pages",()=>{
  it("links only to real Tracker pages",()=>{
    for(const spotlight of SPOTLIGHTS)for(const slug of spotlight.entities??[])expect(entityBySlug(slug),`${spotlight.slug}: ${slug}`).toBeDefined();
  });
  it("gives every spotlight a unique slug and its own page",()=>{
    expect(new Set(SPOTLIGHTS.map((s)=>s.slug)).size).toBe(SPOTLIGHTS.length);
    for(const spotlight of SPOTLIGHTS)expect(findSpotlight(spotlight.slug)).toBe(spotlight);
    expect(spotlightHref("nvidia-frontier-models")).toBe("/news/in-focus/nvidia-frontier-models");
  });
  it("finds nothing for an unknown slug",()=>expect(findSpotlight("nope")).toBeUndefined());
  it("shows only listed spotlights on the News desk, newest first",()=>{
    for(const spotlight of NEWS_SPOTLIGHTS)expect(SPOTLIGHTS).toContain(spotlight);
    expect(NEWS_SPOTLIGHTS[0]).toBe(KOREA_AI_FOR_ALL);
  });
});
