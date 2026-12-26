import {describe,expect,it} from "vitest";
import {pictureColumns} from "./news-desk";

describe("pictureColumns",()=>{
  it("shows one photo wide, two side by side, and avoids a lone photo under three where two across fits",()=>{
    expect([1,2,3,4,5,6,7,8,9,10].map(pictureColumns)).toEqual([1,2,3,2,3,3,3,3,3,2]);
  });
});
