import {describe,expect,it} from "vitest";
import {ENTITIES} from "./entities";
import {MAX_TRACKERS,MAX_TRACKERS_VALUE,isStarter,newTrackerId,parseTrackers,resolveTrackers,serializeTrackers,type Tracker} from "./trackers";

const slugs=ENTITIES.map((entity)=>entity.slug);

describe("trackers cookie",()=>{
  it("round-trips names with spaces and symbols, views and picks",()=>{
    const list:Tracker[]=[
      {id:"all",name:"Tracker",view:"ring",picks:{groups:[],slugs:[]}},
      {id:"ab12cd",name:"AI labs ~ & | chips, 2026",view:"list",picks:{groups:["models"],slugs:[slugs[0]]}},
    ];
    expect(parseTrackers(serializeTrackers(list))).toEqual(list);
  });
  it("round-trips a Prices tracker's coins and tickers, and drops unknown ones",()=>{
    const prices:Tracker={id:"px1",name:"Prices",view:"prices",picks:{groups:[],slugs:[],assets:["coin:btc","stock:AAPL","stock:BRK.B"]}};
    expect(serializeTrackers([prices])).toBe("px1~prices~Prices~*btc.$AAPL.$BRK_B");
    expect(parseTrackers(serializeTrackers([prices]))).toEqual([prices]);
    expect(parseTrackers("px1~prices~P~*btc.*nope.$12.$aapl.$AAPL")).toEqual([{id:"px1",name:"P",view:"prices",picks:{groups:[],slugs:[],assets:["coin:btc","stock:AAPL"]}}]);
  });
  it("returns null for no cookie and an empty list for none",()=>{
    expect(parseTrackers(undefined)).toBeNull();
    expect(parseTrackers("")).toBeNull();
    expect(parseTrackers("none")).toEqual([]);
    expect(serializeTrackers([])).toBe("none");
  });
  it("drops bad ids, duplicate ids, empty names and unknown picks, and caps the count",()=>{
    const raw=["BAD~ring~X~","a1~ring~%20~","a1~list~First~not-a-name.@nope","a1~ring~Again~",`b2~weird~Second~${slugs[1]}`].join("|");
    expect(parseTrackers(raw)).toEqual([
      {id:"a1",name:"First",view:"list",picks:{groups:[],slugs:[]}},
      {id:"b2",name:"Second",view:"ring",picks:{groups:[],slugs:[slugs[1]]}},
    ]);
    const many=Array.from({length:MAX_TRACKERS+3},(_,i)=>`id${i}~ring~T${i}~`).join("|");
    expect(parseTrackers(many)).toHaveLength(MAX_TRACKERS);
  });
  it("fits the most trackers with the most picks within the stored limit",()=>{
    const full=Array.from({length:MAX_TRACKERS},(_,i)=>({id:`id${i}`,name:"x".repeat(32),view:"list" as const,picks:{groups:[],slugs:slugs.slice(0,24)}}));
    expect(serializeTrackers(full).length).toBeLessThanOrEqual(MAX_TRACKERS_VALUE);
  });
  it("makes ids that do not clash",()=>{
    let n=0;const seq=[0.5,0.5,0.25];
    const id=newTrackerId([{id:Math.floor(0.5*36**6).toString(36).padStart(6,"0")}],()=>seq[n++]);
    expect(id).toBe(Math.floor(0.25*36**6).toString(36).padStart(6,"0"));
  });
});

describe("resolveTrackers",()=>{
  it("gives the main Tracker and the starter My tracker by default",()=>{
    const list=resolveTrackers(undefined);
    expect(list.map((t)=>[t.id,t.name,t.view])).toEqual([["all","Tracker","ring"],["mine","My tracker","list"]]);
    expect(list[0].picks).toEqual({groups:[],slugs:[]});
    expect(list[1].picks.slugs.length).toBeGreaterThan(0);
    expect(isStarter(list[1],undefined,undefined)).toBe(true);
  });
  it("carries over the older watchlist and tracker-tile picks",()=>{
    const list=resolveTrackers(undefined,{watch:`${slugs[2]}.${slugs[3]}`,focus:"@crypto"});
    expect(list[0].picks).toEqual({groups:["crypto"],slugs:[]});
    expect(list[1].picks.slugs).toEqual([slugs[2],slugs[3]]);
    expect(isStarter(list[1],undefined,`${slugs[2]}`)).toBe(false);
  });
  it("prefers the trackers cookie when set",()=>{
    expect(resolveTrackers("zz~list~Mine~",{watch:slugs[0]}).map((t)=>t.id)).toEqual(["zz"]);
    expect(resolveTrackers("none")).toEqual([]);
  });
});
