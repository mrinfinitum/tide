import {describe,expect,it} from "vitest";
import {guessGroup,lowercaseVocabulary,namePhrases,scoutFeeds,scoutNames,type ScoutStory} from "./scout";

let n=0;
const story=(title:string,day:number,sourceName="Google News · Big tech AI"):ScoutStory=>({id:`s${++n}`,url:`https://example.com/${n}`,title,sourceName,publishedAt:`2026-12-${String(day).padStart(2,"0")}T10:00:00Z`});

describe("namePhrases",()=>{
  const lower=lowercaseVocabulary(["prices fall as markets wait","it releases","a new model is here","self driving cars"]);
  it("keeps names and multiword names, drops ordinary, stop and descriptive words",()=>{
    expect(namePhrases("Tencent Releases New Model as Prices Fall",lower)).toEqual(["Tencent"]);
    expect(namePhrases("ByteDance AI chief Wu Yonghui resigns",lower)).toEqual(["ByteDance","Wu Yonghui"]);
    expect(namePhrases("AI-powered attacks hit U.S. banks on Monday",lower)).toEqual([]);
    expect(namePhrases("Uber, Lyft and Self-Driving plans",lower)).toEqual(["Uber","Lyft"]);
    expect(namePhrases("Character.AI and xAI and METR",lower)).toEqual(["Character.AI","xAI","METR"]);
  });
});

describe("guessGroup",()=>{
  it("guesses from words in the same headlines, and defaults to companies",()=>{
    expect(guessGroup(["X founder steps down","X CEO says","X ships update"]).group).toBe("leaders");
    expect(guessGroup(["Y humanoid robot walks","Y robots in factories","Y raises money"]).group).toBe("physical");
    expect(guessGroup(["Z raises money","Z hires","Z sued"]).group).toBe("companies");
  });
});

describe("scoutNames",()=>{
  it("proposes an untracked name only when enough publishers named it on enough days, with its stories",()=>{
    const stories=[
      story("Tencent releases a model - Reuters",20),story("Tencent model rivals rivals - CNBC",21),story("Tencent cuts prices - Bloomberg",22),
      story("Rarename appears - Reuters",20),story("Rarename again - Reuters",21),story("Rarename third - Reuters",22),
      story("OpenAI ships a thing - Reuters",20),story("OpenAI ships more - CNBC",21),story("OpenAI ships again - Bloomberg",22),
    ];
    const out=scoutNames(stories);
    expect(out.map((c)=>c.name)).toEqual(["Tencent"]);
    expect(out[0]).toMatchObject({stories:3,publishers:3,days:3});
    expect(out[0].evidence.map((e)=>e.publisher).sort()).toEqual(["Bloomberg","CNBC","Reuters"]);
  });
  it("flags a name mostly seen with a tracked entity as a possible alias",()=>{
    const stories=["Reuters","CNBC","Bloomberg"].map((p,i)=>story(`Anthropic launches Sonnet update - ${p}`,20+i));
    expect(scoutNames(stories)[0]).toMatchObject({name:"Sonnet",alongside:{slug:"anthropic"}});
  });
});

describe("scoutFeeds",()=>{
  it("proposes publishers seen only through Google News on several days, skipping known feeds and aggregators",()=>{
    const stories=[
      ...Array.from({length:6},(_,i)=>story(`OpenAI story ${i} - Rest of Tech`,20+(i%3))),
      ...Array.from({length:6},(_,i)=>story(`Story ${i} - Yahoo Finance`,20+(i%3))),
      ...Array.from({length:6},(_,i)=>story(`Story ${i} - The Verge`,20+(i%3))),
      ...Array.from({length:6},(_,i)=>story(`Story ${i} - One Day Site`,20)),
    ];
    const out=scoutFeeds(stories,["The Verge"]);
    expect(out.map((f)=>f.publisher)).toEqual(["Rest of Tech"]);
    expect(out[0]).toMatchObject({stories:6,days:3,trackedShare:1});
  });
  it("leaves dismissed names and feeds out",()=>{
    const names=["Reuters","CNBC","Bloomberg"].map((p,i)=>story(`Tencent ships - ${p}`,20+i));
    expect(scoutNames(names,undefined,new Set(["tencent"]))).toEqual([]);
    const feeds=Array.from({length:6},(_,i)=>story(`Story ${i} - Rest of Tech`,20+(i%3)));
    expect(scoutFeeds(feeds,[],undefined,new Set(["restoftech"]))).toEqual([]);
  });
});
