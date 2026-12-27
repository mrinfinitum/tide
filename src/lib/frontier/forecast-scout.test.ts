import {describe,expect,it} from "vitest";
import {overlap,scoutSignals,signalKey} from "./forecast-scout";
import type {Signal} from "./forecasts";

const at=(day:number)=>`2026-12-${String(day).padStart(2,"0")}T12:00:00.000Z`;
let n=0;
const story=(title:string,source="Example News",day=20,url?:string)=>({id:`s${++n}`,url:url??`https://example.com/story-${n}`,title:`${title} - ${source}`,sourceName:"Google News · Test",publishedAt:at(day)});

describe("scoutSignals",()=>{
  it("proposes headlines that name a forecast topic and read like a signal",()=>{
    const out=scoutSignals([story("Visa launches agent payments for AI shoppers"),story("Humanoid robots: a think piece on the future")]);
    expect(out.map((c)=>c.title)).toEqual(["Visa launches agent payments for AI shoppers"]);
    expect(out[0]).toMatchObject({topic:"transactions",kind:"product",publisher:"Example News"});
  });
  it("leaves out market chatter, already-tracked signals, skipped keys and headlines with no signal word",()=>{
    const existing=[{uri:"https://example.com/known"} as Signal];
    const out=scoutSignals([
      story("Stablecoin stocks surge after Treasury act"),
      story("New MCP protocol release","Example News",20,"https://example.com/known"),
      story("W3C publishes verifiable credentials standard","W3C",21,"https://www.w3.org/news/vc"),
      story("Opinion: why digital identity matters"),
    ],undefined,new Set([signalKey("https://www.w3.org/news/vc")]),existing);
    expect(out).toEqual([]);
  });
  it("treats one story from several publishers as one suggestion, listing the others",()=>{
    const out=scoutSignals([
      story("Treasury finalizes stablecoin rules under the GENIUS Act","Reuters",22),
      story("US Treasury sets GENIUS Act threshold for stablecoin issuers","CoinDesk",21),
      story("China threatens retaliation over US bill on Nvidia AI chips","Jerusalem Post",22),
      story("Trump to sign China AI chip crackdown bill","Star-Advertiser",21),
    ]);
    expect(out).toHaveLength(2);
    expect(out.find((c)=>c.topic==="crypto")?.alsoReported.map((e)=>e.publisher)).toContain("CoinDesk");
  });
  it("caps suggestions per topic and in total",()=>{
    const makers=["Acme","Borealis","Cygnus","Delphi","Euclid","Fathom","Gantry","Helix","Ionic","Juniper"];
    const places=["Ohio warehouses","Korean shipyards","German kitchens","Texas farms","Osaka hospitals","Lagos markets","Lyon schools","Perth mines","Quebec hotels","Dubai airports"];
    const many=makers.map((maker,i)=>story(`${maker} unveils humanoid robot for ${places[i]}`,`Pub ${i}`,20));
    expect(scoutSignals(many,{limit:15,perTopic:4})).toHaveLength(4);
    expect(scoutSignals(many,{limit:2,perTopic:4})).toHaveLength(2);
  });
});

describe("signalKey and overlap",()=>{
  it("keys a story by host and path, ignoring www, query and trailing slash",()=>{
    expect(signalKey("https://www.Example.com/a/b/?utm=1#x")).toBe("example.com/a/b");
  });
  it("scores shared distinctive words, treating plurals as the same word",()=>{
    expect(overlap("Senate bill on Nvidia exports","Senate bills on Nvidia export")).toBe(1);
    expect(overlap("Acme unveils humanoid robot","Borealis humanoid robots arrive")).toBe(0);
    expect(overlap("Robots in factories","Stablecoin rules")).toBe(0);
  });
});
