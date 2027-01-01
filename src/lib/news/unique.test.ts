import {describe,expect,it} from "vitest";
import {headlineKey,MAX_STORED_URL_BYTES,oneRowPerStory,partitionStorableUrls,uniqueByUrl} from "./unique";

describe("partitionStorableUrls",()=>{
  it("keeps links up to the limit and sets aside longer ones, counting bytes rather than characters",()=>{
    const atLimit={url:"https://x/"+"a".repeat(MAX_STORED_URL_BYTES-10)};
    const over={url:"https://x/"+"a".repeat(MAX_STORED_URL_BYTES-9)};
    const wide={url:"https://x/"+"é".repeat(MAX_STORED_URL_BYTES/2)};
    expect(partitionStorableUrls([atLimit,over,wide])).toEqual({storable:[atLimit],tooLong:[over,wide]});
  });
});

describe("uniqueByUrl",()=>{
  it("keeps the first copy of each URL, taking a later copy's image only when the first has none",()=>{
    const rows=uniqueByUrl([
      {url:"a",source:"one",imageUrl:null},
      {url:"b",source:"one",imageUrl:"https://x/b1.jpg"},
      {url:"a",source:"two",imageUrl:"https://x/a.jpg"},
      {url:"b",source:"two",imageUrl:"https://x/b2.jpg"},
    ]);
    expect(rows).toEqual([{url:"a",source:"one",imageUrl:"https://x/a.jpg"},{url:"b",source:"one",imageUrl:"https://x/b1.jpg"}]);
  });
});

describe("oneRowPerStory",()=>{
  type Row={id:string;headline:string;image:boolean};
  const rows=(...list:[string,string,boolean][]):Row[]=>list.map(([id,headline,image])=>({id,headline,image}));
  const merge=(list:Row[])=>oneRowPerStory(list,(row)=>row.headline,(row)=>row.image).map((row)=>row.id);
  it("shows a story once, as the copy with a picture, in the place of its newest copy",()=>{
    expect(merge(rows(["gn","Nvidia buys a chip startup for $2bn",false],["other","Something else happened today here",false],["bi","Nvidia buys a chip startup for $2bn",true]))).toEqual(["bi","other"]);
  });
  it("matches headlines regardless of case and punctuation",()=>{
    expect(headlineKey("‘Who will buy them?’ — AI, jobs")).toBe(headlineKey("Who will buy them? AI jobs"));
    expect(merge(rows(["a","OpenAI's new model: what it does",false],["b","OpenAIs New Model — What It Does",true]))).toEqual(["b"]);
  });
  it("keeps the first copy when none or both have pictures, and never merges very short headlines",()=>{
    expect(merge(rows(["a","Apple sues Samsung over chips",false],["b","Apple sues Samsung over chips",false]))).toEqual(["a"]);
    expect(merge(rows(["a","Apple sues Samsung over chips",true],["b","Apple sues Samsung over chips",true]))).toEqual(["a"]);
    expect(merge(rows(["a","AI news",false],["b","AI news",true]))).toEqual(["a","b"]);
  });
});
