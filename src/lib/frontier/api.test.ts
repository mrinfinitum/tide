import {describe,expect,it} from "vitest";
import {parseRecordFile,parseReleaseFile} from "./api";

describe("API file names",()=>{
  it("parses record files",()=>{
    expect(parseRecordFile("REC-2025-0001.json")).toEqual({id:"REC-2025-0001",version:undefined});
    expect(parseRecordFile("REC-2025-0001.v12.json")).toEqual({id:"REC-2025-0001",version:12});
    for(const bad of ["REC-2025-0001","REC-2025-0001.v0.json","rec-2025-0001.json","REC-2025-0001.v1.json.bak","../x.json"])expect(parseRecordFile(bad)).toBeNull();
  });
  it("parses release files",()=>{
    expect(parseReleaseFile("latest.json")).toEqual({latest:true});
    expect(parseReleaseFile("2026-Q4.json")).toEqual({quarter:"2026-Q4"});
    expect(parseReleaseFile("2026-Q5.json")).toBeNull();
  });
});
