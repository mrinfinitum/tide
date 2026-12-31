import {afterEach,describe,expect,it,vi} from "vitest";
import {CACHE_WARN_BYTES,measuredRead} from "./measured-read";

describe("measuredRead",()=>{
  afterEach(()=>vi.restoreAllMocks());

  it("passes the result through and logs its size",async()=>{
    const info=vi.spyOn(console,"info").mockImplementation(()=>{});
    const read=measuredRead("small",async(n:number)=>({n}));
    expect(await read(3)).toEqual({n:3});
    expect(info).toHaveBeenCalledWith("[db-read] small: 7 bytes");
  });

  it("warns when a result is near the 2 MB cache limit",async()=>{
    const warn=vi.spyOn(console,"warn").mockImplementation(()=>{});
    await measuredRead("big",async()=>"x".repeat(CACHE_WARN_BYTES))();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("[db-read] big:"));
  });
});
