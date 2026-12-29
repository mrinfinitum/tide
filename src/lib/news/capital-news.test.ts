import {describe,expect,it} from "vitest";
import {pickCapitalStories,type CapitalCandidate} from "./capital-news";

const PHOTO="https://cdn.arstechnica.net/wp-content/uploads/a.jpg";
const SUMMARY="Meta says the Louisiana campus will draw on new gas plants and batteries built for it by the local utility.";
const story=(id:string,publishedAt:string,extra:Partial<CapitalCandidate>={}):CapitalCandidate=>({id,title:`Story ${id}`,summary:null,imageUrl:null,publishedAt,...extra});

describe("pickCapitalStories",()=>{
  it("leaves out bare headlines and photos from hosts the site may not show",()=>{
    const picked=pickCapitalStories([story("bare","2026-12-28"),story("offlist","2026-12-27",{imageUrl:"https://unknown.example/a.jpg"}),story("short","2026-12-26",{summary:"Too short."}),story("text","2026-12-25",{summary:SUMMARY})],6);
    expect(picked.map((s)=>s.id)).toEqual(["text"]);
  });
  it("fills with photo stories first, then summaries, and returns them newest first",()=>{
    const picked=pickCapitalStories([story("t1","2026-12-28",{summary:SUMMARY}),story("p1","2026-12-20",{imageUrl:PHOTO}),story("p2","2026-12-21",{imageUrl:PHOTO}),story("t2","2026-12-27",{summary:SUMMARY})],3);
    expect(picked.map((s)=>s.id)).toEqual(["t1","p2","p1"]);
  });
  it("counts the same headline from two outlets once, keeping the newest",()=>{
    const picked=pickCapitalStories([story("a","2026-12-28",{title:"Nvidia invests $5 billion - Reuters",imageUrl:PHOTO}),story("b","2026-12-27",{title:"Nvidia invests $5 billion - CNBC",imageUrl:PHOTO})],6);
    expect(picked.map((s)=>s.id)).toEqual(["a"]);
  });
});
