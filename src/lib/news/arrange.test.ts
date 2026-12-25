import {describe,expect,it} from "vitest";
import {arrangeStories} from "./arrange";

const row=(id:string,image=false)=>({id,image});
const ids=(rows:{id:string}[])=>rows.map((r)=>r.id);

describe("arrangeStories",()=>{
  it("leads with the newest story that has an image, then picture cards, then the rest, each once",()=>{
    const rows=[row("a"),row("b",true),row("c"),row("d",true),row("e",true)];
    const {lead,featured,rest}=arrangeStories(rows,(r)=>r.image,{featuredCount:1});
    expect(lead?.id).toBe("b");
    expect(ids(featured)).toEqual(["d"]);
    expect(ids(rest)).toEqual(["a","c","e"]);
  });
  it("leads with the newest story when none in the lead window has an image",()=>{
    const rows=[row("a"),row("b"),row("c",true)];
    const {lead,featured,rest}=arrangeStories(rows,(r)=>r.image,{leadWindow:2});
    expect(lead?.id).toBe("a");
    expect(ids(featured)).toEqual(["c"]);
    expect(ids(rest)).toEqual(["b"]);
  });
  it("handles no stories and no images",()=>{
    expect(arrangeStories([],()=>true)).toEqual({lead:null,featured:[],rest:[]});
    const {lead,featured,rest}=arrangeStories([row("a"),row("b")],(r)=>r.image);
    expect([lead?.id,ids(featured),ids(rest)]).toEqual(["a",[],["b"]]);
  });
});
