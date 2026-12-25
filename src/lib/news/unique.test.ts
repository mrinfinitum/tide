import {describe,expect,it} from "vitest";
import {uniqueByUrl} from "./unique";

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
