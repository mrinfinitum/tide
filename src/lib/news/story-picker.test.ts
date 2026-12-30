import {describe,expect,it} from "vitest";
import {headlineTerms,storyClusters,uncoveredClusters,type PickerHeadline} from "./story-picker";

let n=0;
const row=(title:string,sourceName:string,publishedAt="2026-12-29T10:00:00Z"):PickerHeadline=>({id:String(++n),title,sourceName,url:`https://example.com/${n}`,publishedAt});

// Filler headlines so the window has enough rows for "common" to mean something.
const filler=Array.from({length:60},(_,i)=>row(`Unrelated story number ${i} about topic${i} and thing${i}`,`Outlet ${i}`));

describe("headlineTerms",()=>{
  it("drops the publisher suffix, stop words and short words",()=>{
    const terms=headlineTerms("Nvidia says it will build frontier AI models - Reuters","Google News");
    expect(terms.has("nvidia")).toBe(true);
    expect(terms.has("frontier")).toBe(true);
    expect(terms.has("reuters")).toBe(false);
    expect(terms.has("says")).toBe(false);
    expect(terms.has("ai")).toBe(false);
  });
});

describe("storyClusters",()=>{
  const nvidia=[
    row("Nvidia plans frontier AI models of its own - Reuters","Google News","2026-12-29T09:00:00Z"),
    row("Jensen Huang: Nvidia will be a frontier model company - TechSpot","Google News","2026-12-29T11:00:00Z"),
    row("Nvidia frontier model push puts it against customers - The Verge","Google News","2026-12-29T12:00:00Z"),
    row("Nvidia frontier ambitions explained","Ars Technica","2026-12-29T13:00:00Z"),
  ];
  const lone=[row("Small startup raises seed round for widget robots","TechCrunch"),row("Widget robots startup seed round","TechCrunch")];

  it("groups headlines that share distinctive words and counts publishers",()=>{
    const clusters=storyClusters([...nvidia,...lone,...filler]);
    expect(clusters).toHaveLength(1);
    expect(clusters[0].publishers).toBe(4);
    expect(clusters[0].terms).toEqual(expect.arrayContaining(["nvidia","frontier"]));
    expect(clusters[0].headlines[0].publishedAt).toBe("2026-12-29T13:00:00Z");
    expect(clusters[0].headlines.map((h)=>h.publisher)).toContain("Reuters");
  });

  it("leaves out stories from too few publishers",()=>{
    expect(storyClusters([...lone,...filler])).toEqual([]);
  });

  it("counts one publisher once, however many headlines it ran",()=>{
    const repeats=[row("Nvidia frontier model news","Reuters"),row("More Nvidia frontier model news","Reuters"),row("Nvidia frontier model update","Reuters")];
    expect(storyClusters([...repeats,...filler])).toEqual([]);
  });

  it("ranks the most-covered story first and keeps its key stable across runs",()=>{
    const second=[row("OpenAI lawsuit ruling lands - BBC","Google News"),row("Judge rules in OpenAI lawsuit - CNN","Google News"),row("OpenAI lawsuit: what the ruling means","Wired")];
    const first=storyClusters([...second,...nvidia,...filler]);
    expect(first.map((c)=>c.publishers)).toEqual([4,3]);
    const again=storyClusters([...filler.slice(0,50),...nvidia,...second]);
    expect(again.map((c)=>c.key)).toEqual(first.map((c)=>c.key));
  });

  it("handles an empty window",()=>expect(storyClusters([])).toEqual([]));

  it("puts each headline in one story only, so stories do not chain together",()=>{
    const tesla=[row("Tesla robotaxi frontier expansion","Wired"),row("Tesla robotaxi expansion city","Reuters"),row("Tesla robotaxi rollout expansion","CNBC")];
    const clusters=storyClusters([...nvidia,...tesla,...filler]);
    expect(clusters).toHaveLength(2);
    const urls=clusters.flatMap((c)=>c.headlines.map((h)=>h.url));
    expect(new Set(urls).size).toBe(urls.length);
  });
});

describe("uncoveredClusters",()=>{
  const cluster=(key:string,titles:string[])=>({key,terms:[],publishers:titles.length,latest:"2026-12-29",headlines:titles.map((title)=>({title,publisher:title,url:"https://example.com",publishedAt:"2026-12-29"}))});
  const nvidia=cluster("frontier-nvidia",["Nvidia frontier models","Nvidia frontier model company","Huang on chips"]);
  const court=cluster("court-openai",["OpenAI court ruling","Judge rules on OpenAI","OpenAI appeal"]);
  it("leaves out stories drafted recently",()=>expect(uncoveredClusters([nvidia,court],new Set(["court-openai"]),[]).map((c)=>c.key)).toEqual(["frontier-nvidia"]));
  it("leaves out stories a live spotlight already covers",()=>{
    const live={headline:/\bNvidia\b.*\bfrontier\b/i};
    expect(uncoveredClusters([nvidia,court],new Set(),[live]).map((c)=>c.key)).toEqual(["court-openai"]);
  });
  it("keeps a story when only one headline happens to match",()=>{
    expect(uncoveredClusters([court],new Set(),[{headline:/\bappeal\b/i}]).map((c)=>c.key)).toEqual(["court-openai"]);
  });
});
