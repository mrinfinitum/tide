import {describe,expect,it} from "vitest";
import {checkDraft,draftSpotlight,fetchedPages,normalizeUrl,slugify,type DraftContext,type DraftOutput} from "./spotlight-draft";
import {claimProblem} from "./spotlight";

const src=(url:string,publishedAt="2026-12-29",primary=false)=>({name:new URL(url).hostname,url,publishedAt,primary});

const base=():DraftOutput=>({
  publish:true,skipReason:"",title:"Lab releases a new model",lede:"A lab released a model. It matters because of X.",category:"power_concentration",topic:"",
  claims:[
    {text:"The lab released the model on Monday.",status:"reported",sources:[src("https://lab.example/news/model","2026-12-29",true)]},
    {text:"Two outlets say it beats rivals.",status:"reported",sources:[src("https://www.reuters.com/tech/model/"),src("https://www.theverge.com/model")]},
    {text:"The lab says it is the best; no independent test yet.",status:"unverified",sources:[src("https://lab.example/news/model","2026-12-29",true)]},
  ],
  coverageTerms:["Model Z","new model"],leftOut:"Gossip.",
});

const context=(extra:string[]=[]):DraftContext=>({
  fetched:new Set(["https://lab.example/news/model","https://reuters.com/tech/model","https://theverge.com/model",...extra].map((u)=>normalizeUrl(u)!)),
  checkedAt:"2026-12-30",since:"2026-12-28",leads:[],terms:["fallback"],
});

describe("normalizeUrl and slugify",()=>{
  it("treats the same page written differently as one",()=>{
    expect(normalizeUrl("https://www.Reuters.com/tech/model/#top")).toBe(normalizeUrl("https://reuters.com/tech/model"));
    expect(normalizeUrl("not a url")).toBeNull();
    expect(normalizeUrl("ftp://x.example/a")).toBeNull();
  });
  it("makes a readable address from a title",()=>expect(slugify("Is the mind quantum? A neuroscientist's idea")).toBe("is-the-mind-quantum-a-neuroscientist-s-idea"));
});

describe("checkDraft",()=>{
  it("passes a draft whose sources were all opened and meet the bar",()=>{
    const result=checkDraft(base(),context());
    expect(result.ok).toBe(true);
    if(!result.ok)return;
    expect(result.draft.claims).toHaveLength(3);
    expect(result.draft.notes).toEqual([]);
    for(const claim of result.draft.claims)expect(claimProblem(claim,"2026-12-30")).toBeNull();
    expect(result.draft.slug).toBe("lab-releases-a-new-model");
    expect(result.draft.category).toBe("power_concentration");
  });

  it("drops sources the model never opened, so an invented link cannot be cited",()=>{
    const output=base();
    output.claims[1].sources.push(src("https://invented.example/story"));
    output.claims.push({text:"A claim resting only on a made-up page.",status:"reported",sources:[src("https://made-up.example/x")]});
    const result=checkDraft(output,context());
    expect(result.ok).toBe(true);
    if(!result.ok)return;
    expect(result.draft.claims.flatMap((c)=>c.sources.map((s)=>s.url))).not.toContain("https://invented.example/story");
    expect(result.draft.claims.map((c)=>c.text)).not.toContain("A claim resting only on a made-up page.");
    expect(result.draft.notes.some((n)=>n.includes("did not open"))).toBe(true);
  });

  it("drops social posts, undated and future-dated sources",()=>{
    const output=base();
    output.claims.push({text:"Another outlet confirms the date.",status:"reported",sources:[src("https://lab.example/news/model","2026-12-29",true)]});
    output.claims[0].sources=[src("https://x.com/someone/status/1"),src("https://lab.example/news/model","Dec 29",true),src("https://reuters.com/tech/model","2027-01-05")];
    const result=checkDraft(output,context(["https://x.com/someone/status/1"]));
    expect(result.ok).toBe(true);
    if(!result.ok)return;
    expect(result.draft.claims).toHaveLength(3);
    expect(result.draft.notes.filter((n)=>n.startsWith("Dropped a source"))).toHaveLength(3);
  });

  it("marks a reported claim with one non-primary publisher as unverified",()=>{
    const output=base();
    output.claims.push({text:"One outlet reports a deal.",status:"reported",sources:[src("https://reuters.com/tech/model")]});
    const result=checkDraft(output,context());
    expect(result.ok).toBe(true);
    if(!result.ok)return;
    const claim=result.draft.claims.find((c)=>c.text.startsWith("One outlet"))!;
    expect(claim.status).toBe("unverified");
    expect(claim.text).toContain("Only one publisher confirms this so far.");
  });

  it("rejects a draft the model declined, or one with too little left",()=>{
    expect(checkDraft({...base(),publish:false,skipReason:"Not about AI."},context())).toMatchObject({ok:false,reason:"Not about AI."});
    const thin=base();thin.claims=thin.claims.slice(0,2);
    expect(checkDraft(thin,context()).ok).toBe(false);
    const unverified=base();unverified.claims=unverified.claims.map((c)=>({...c,status:"unverified" as const}));
    expect(checkDraft(unverified,context())).toMatchObject({ok:false});
  });

  it("uses a topic label when no threat category fits",()=>{
    const result=checkDraft({...base(),category:"none",topic:"Can machines think?"},context());
    expect(result.ok&&result.draft.topic).toBe("Can machines think?");
    expect(result.ok&&result.draft.category).toBeUndefined();
  });
});

describe("draftSpotlight",()=>{
  it("finds coverage by the draft's words and skips social headlines",()=>{
    const result=checkDraft(base(),context());
    if(!result.ok)throw new Error(result.reason);
    const spotlight=draftSpotlight(result.draft);
    expect(spotlight.likePatterns).toEqual(["%Model Z%","%new model%"]);
    expect(spotlight.headline.test("Lab unveils Model Z to rivals")).toBe(true);
    expect(spotlight.headline.test("Model Zeta is something else")).toBe(false);
    expect(spotlight.noise?.test("Model Z is here - X")).toBe(true);
    expect(spotlight.eyebrow).toBe("In focus");
  });
});

describe("fetchedPages",()=>{
  it("collects only pages the fetch tool actually returned",()=>{
    const blocks=[
      {type:"text",text:"see https://never-opened.example/a"},
      {type:"web_fetch_tool_result",tool_use_id:"1",content:{type:"web_fetch_result",url:"https://www.reuters.com/tech/model/",retrieved_at:null,content:{type:"document",title:"Reuters story",source:{type:"text",media_type:"text/plain",data:""}}}},
      {type:"web_fetch_tool_result",tool_use_id:"2",content:{type:"web_fetch_tool_result_error",error_code:"url_not_accessible"}},
    ] as unknown as Parameters<typeof fetchedPages>[0];
    const pages=fetchedPages(blocks);
    expect([...pages.keys()]).toEqual(["reuters.com/tech/model"]);
    expect(pages.get("reuters.com/tech/model")?.title).toBe("Reuters story");
  });
});
