import {describe,expect,it} from "vitest";
import {articleList} from "./article-list";
import type {FeaturedEssay} from "./featured-essays";
import type {StoredColumn} from "@/lib/data/repositories/columns";

const column=(id:string,writer:string,publishedAt:string,url=`https://example.com/${id}`):StoredColumn=>({id,writer,url,title:`Column ${id}`,excerpt:"Opening words.",publishedAt,retrievedAt:publishedAt});
const essay=(author:string,published:string,url:string,retrieved="2026-12-28T00:00:00Z"):FeaturedEssay=>({title:`Essay by ${author}`,author,publication:"Own site",url,published,summary:"Our summary.",retrieved_at:retrieved,content_hash:"abc"});
const AS_OF="2026-12-28T12:00:00.000Z";

describe("articleList",()=>{
  it("merges columns and essays newest first, sorting a month-only essay as the first of its month",()=>{
    const list=articleList([column("c1","marcus","2026-12-27T10:00:00.000Z"),column("c2","altman","2026-11-15T10:00:00.000Z")],[essay("Someone Else","2026-12-28","https://x.example/e1"),essay("Another","2026-11","https://x.example/e2")],{asOfIso:AS_OF});
    expect(list.map((e)=>e.id)).toEqual(["essay:https://x.example/e1","c1","c2","essay:https://x.example/e2"]);
    expect(list[0]).toMatchObject({kind:"essay",textBy:"frontier-drift"});
    expect(list[1]).toMatchObject({kind:"column",textBy:"writer",author:"Gary Marcus"});
  });
  it("shows an essay that is also in the writer's feed once, as the essay",()=>{
    const list=articleList([column("c1","marcus","2026-12-28T10:00:00.000Z","https://garymarcus.substack.com/p/a?utm=x")],[essay("Gary Marcus","2026-12-28","https://garymarcus.substack.com/p/a")],{asOfIso:AS_OF});
    expect(list.map((e)=>e.kind)).toEqual(["essay"]);
    expect(list[0].writer).toBe("marcus");
  });
  it("keeps essays under a filter only when their author is a writer that filter keeps",()=>{
    const columns=[column("c1","marcus","2026-12-27T10:00:00.000Z")];
    const essays=[essay("Gary Marcus","2026-12-20","https://m.example/e"),essay("Unfollowed Person","2026-12-21","https://u.example/e")];
    expect(articleList(columns,essays,{stance:"skeptic",asOfIso:AS_OF}).map((e)=>e.id)).toEqual(["c1","essay:https://m.example/e"]);
    expect(articleList(columns,essays,{writer:"altman",asOfIso:AS_OF})).toEqual([]);
  });
  it("leaves out essays retrieved after the page's time",()=>{
    expect(articleList([],[essay("A","2026-12-28","https://a.example/e","2026-12-29T00:00:00Z")],{asOfIso:AS_OF})).toEqual([]);
  });
});
