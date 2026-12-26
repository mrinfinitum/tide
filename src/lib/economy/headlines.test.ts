import {describe,expect,it} from "vitest";
import type {NewsDeskRow} from "@/lib/data/repositories/news";
import {economyHeadlines} from "./headlines";

const row=(id:string,publishedAt:string,categories:string[],status:"classified"|"refused"="classified"):NewsDeskRow=>({
  id,url:`https://example.org/${id}`,title:id,summary:null,sourceName:"Example",sourceKind:"press",publishedAt,availableAt:publishedAt,imageUrl:null,
  classification:{status,model:"m",classifiedAt:publishedAt,relevant:true,stage:null,domains:[],signals:categories.map((category)=>({category,severity:1,rationale:""})) as never,entities:[],neutralSummary:null,economicRelevance:null},
});

describe("economy headlines",()=>{
  it("keeps jobs-and-economy stories, newest first",()=>{
    const rows=[row("a","2026-12-20T00:00:00Z",["labor_displacement"]),row("b","2026-12-24T00:00:00Z",["cyber"]),row("c","2026-12-25T00:00:00Z",["labor_displacement","cyber"]),row("d","2026-12-26T00:00:00Z",["labor_displacement"],"refused")];
    expect(economyHeadlines(rows).map((r)=>r.id)).toEqual(["c","a"]);
  });
  it("caps the list",()=>{
    const rows=Array.from({length:8},(_,i)=>row(String(i),`2026-12-${String(10+i).padStart(2,"0")}T00:00:00Z`,["labor_displacement"]));
    expect(economyHeadlines(rows,5)).toHaveLength(5);
  });
});
