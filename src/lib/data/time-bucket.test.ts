import {describe,expect,it} from "vitest";
import {bucketIso} from "./time-bucket";

describe("bucketIso",()=>{
  it("rounds down to the start of the five-minute period",()=>{
    expect(bucketIso("2026-12-26T10:38:59.999Z")).toBe("2026-12-26T10:35:00.000Z");
    expect(bucketIso("2026-12-26T10:35:00.000Z")).toBe("2026-12-26T10:35:00.000Z");
  });
  it("never moves a time later, so a window's end cannot admit later rows",()=>{
    for(const iso of ["2026-12-26T00:00:01Z","2026-12-31T23:59:59Z","2027-01-01T00:04:59Z"])expect(Date.parse(bucketIso(iso))).toBeLessThanOrEqual(Date.parse(iso));
  });
  it("gives the same key to times in the same period",()=>{
    expect(bucketIso("2026-12-26T10:36:00Z")).toBe(bucketIso("2026-12-26T10:39:30Z"));
  });
  it("leaves an unreadable value alone",()=>{
    expect(bucketIso("not a date")).toBe("not a date");
  });
});
