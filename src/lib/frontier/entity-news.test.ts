import {describe,expect,it} from "vitest";
import {byDay,chartBuckets,countsPer,leadStory,storiesNaming} from "./entity-news";
import {entityBySlug,entityLikePatterns} from "./entities";

const story=(id:string,title:string,publishedAt:string,summary:string|null=null)=>({id,url:`https://example.com/${id}`,title,sourceName:"Example",publishedAt,summary});

describe("entity news",()=>{
  it("pre-filter patterns cover every alias and drop optional characters",()=>{
    const musk=entityLikePatterns(entityBySlug("elon-musk")!);
    expect(musk).toContain("%Elon Musk%");
    expect(musk).toContain("%Musk%");
    const stable=entityBySlug("stablecoins");
    if(stable)expect(entityLikePatterns(stable).every((p)=>!p.includes("?"))).toBe(true);
  });
  it("keeps only stories that name the entity, without syndicated duplicates, newest first",()=>{
    const list=storiesNaming("elon-musk",[
      story("1","Musk unveils plan - Reuters","2026-12-20T10:00:00Z"),
      story("2","Musk unveils plan - AP","2026-12-20T11:00:00Z"),
      story("3","Muskrat population grows","2026-12-21T10:00:00Z"),
      story("4","Elon Musk speaks","2026-12-22T10:00:00Z"),
    ]);
    expect(list.map((s)=>s.id)).toEqual(["4","2"]);
  });
  it("counts mentions per bucket, oldest first, ignoring future and older stories",()=>{
    const asOf="2026-12-25T00:00:00Z";
    const counts=countsPer([
      {publishedAt:"2026-12-24T00:00:00Z"},{publishedAt:"2026-12-20T00:00:00Z"},
      {publishedAt:"2026-12-15T00:00:00Z"},{publishedAt:"2026-10-01T00:00:00Z"},{publishedAt:"2026-12-26T00:00:00Z"},
    ],asOf,7,3);
    expect(counts.map((c)=>c.count)).toEqual([0,1,2]);
    expect(countsPer([{publishedAt:"2026-12-24T12:00:00Z"}],asOf,1,7).map((c)=>c.count)).toEqual([0,0,0,0,0,0,1]);
    expect(counts).toHaveLength(3);
  });
  it("charts daily while collection is young and weekly once it is older, within the window",()=>{
    const asOf="2026-12-25T00:00:00Z";
    expect(chartBuckets("2026-12-23T00:00:00Z",asOf,90)).toEqual({bucketDays:1,buckets:7});
    expect(chartBuckets("2026-12-10T00:00:00Z",asOf,90)).toEqual({bucketDays:1,buckets:15});
    expect(chartBuckets("2026-11-01T00:00:00Z",asOf,90)).toEqual({bucketDays:7,buckets:8});
    expect(chartBuckets("2025-01-01T00:00:00Z",asOf,90)).toEqual({bucketDays:7,buckets:13});
    expect(chartBuckets(null,asOf,90)).toEqual({bucketDays:7,buckets:13});
  });
  it("groups stories by day, newest day first",()=>{
    const days=byDay([{publishedAt:"2026-12-20T10:00:00Z"},{publishedAt:"2026-12-22T09:00:00Z"},{publishedAt:"2026-12-20T08:00:00Z"}]);
    expect(days.map((d)=>[d.day,d.stories.length])).toEqual([["2026-12-22",1],["2026-12-20",2]]);
  });
});

describe("newsSections",()=>{
  it("splits the last week from older days and folds long days",async()=>{
    const {newsSections}=await import("./entity-news");
    const at=(day:string,n:number)=>Array.from({length:n},(_,i)=>({publishedAt:`2026-12-${day}T${String(23-i).padStart(2,"0")}:00:00Z`}));
    const sections=newsSections([...at("27",10),...at("21",2),...at("20",3),...at("02",1)],{recentDays:7,perDay:8});
    expect(sections.recent.map((d)=>d.day)).toEqual(["2026-12-27","2026-12-21"]);
    expect(sections.recent[0].shown).toHaveLength(8);
    expect(sections.recent[0].more).toHaveLength(2);
    expect(sections.older.map((d)=>d.day)).toEqual(["2026-12-20","2026-12-02"]);
    expect(sections.olderCount).toBe(4);
    expect(newsSections([])).toEqual({recent:[],older:[],olderCount:0});
  });
});

describe("leadStory",()=>{
  const day=[{id:"a",pic:false},{id:"b",pic:true},{id:"c",pic:true}];
  it("leads with the newest pictured story and keeps the rest in order",()=>{
    const {lead,rest}=leadStory(day,(s)=>s.pic);
    expect(lead?.id).toBe("b");
    expect(rest.map((s)=>s.id)).toEqual(["a","c"]);
  });
  it("falls back to the newest story when none has a picture",()=>{
    const {lead,rest}=leadStory(day.map((s)=>({...s,pic:false})),(s)=>s.pic);
    expect(lead?.id).toBe("a");
    expect(rest.map((s)=>s.id)).toEqual(["b","c"]);
  });
  it("has no lead for an empty day",()=>{
    expect(leadStory([],()=>true)).toEqual({lead:null,rest:[]});
  });
});
