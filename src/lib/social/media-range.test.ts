import {expect,it} from "vitest";
import {CLIP_CHUNK,byteRange} from "./media-range";

const TOTAL=1_000_000;
it("sends exactly what a closed or tail range names",()=>{
  expect(byteRange("bytes=0-1",TOTAL,true)).toEqual({start:0,end:1});
  expect(byteRange("bytes=100-900000",TOTAL,true)).toEqual({start:100,end:900000});
  expect(byteRange("bytes=999990-2000000",TOTAL,true)).toEqual({start:999990,end:999999});
  expect(byteRange("bytes=-500",TOTAL,true)).toEqual({start:999500,end:999999});
  expect(byteRange("bytes=-5000000",TOTAL,true)).toEqual({start:0,end:999999});
});
it("cuts an open range short for a clip, and lets the browser carry on to the end, but never for a picture",()=>{
  expect(byteRange("bytes=0-",TOTAL,true)).toEqual({start:0,end:CLIP_CHUNK-1});
  let next=0,parts=0;
  while(next<TOTAL){const r=byteRange(`bytes=${next}-`,TOTAL,true);if(!r||r==="unsatisfiable")throw new Error("stopped early");expect(r.start).toBe(next);next=r.end+1;parts++;}
  expect([next,parts]).toEqual([TOTAL,Math.ceil(TOTAL/CLIP_CHUNK)]);
  expect(byteRange("bytes=0-",TOTAL,false)).toEqual({start:0,end:999999});
});
it("refuses a range past the end and ignores one it can't read",()=>{
  expect(byteRange("bytes=1000000-",TOTAL,true)).toBe("unsatisfiable");
  expect(byteRange("bytes=9-3",TOTAL,true)).toBe("unsatisfiable");
  for(const h of [null,"","bytes=-","bytes=0-1,5-9","items=0-1"])expect(byteRange(h,TOTAL,true)).toBeNull();
});
