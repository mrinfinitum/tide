import {describe,expect,it} from "vitest";
import {bucketIso,dayIso} from "./time-bucket";

describe("bucketIso",()=>{
  it("rounds down to the start of the hour",()=>{
    expect(bucketIso("2026-12-26T10:38:59.999Z")).toBe("2026-12-26T10:00:00.000Z");
    expect(bucketIso("2026-12-26T10:00:00.000Z")).toBe("2026-12-26T10:00:00.000Z");
  });
  it("never moves a time later, so a window's end cannot admit later rows",()=>{
    for(const iso of ["2026-12-26T00:00:01Z","2026-12-31T23:59:59Z","2027-01-01T00:04:59Z"])expect(Date.parse(bucketIso(iso))).toBeLessThanOrEqual(Date.parse(iso));
  });
  it("gives the same key to times in the same hour",()=>{
    expect(bucketIso("2026-12-26T10:06:00Z")).toBe(bucketIso("2026-12-26T10:59:30Z"));
  });
  it("leaves an unreadable value alone",()=>{
    expect(bucketIso("not a date")).toBe("not a date");
  });
});

describe("dayIso",()=>{
  it("rounds down to the start of the UTC day",()=>{
    expect(dayIso("2026-12-26T23:59:59.999Z")).toBe("2026-12-26T00:00:00.000Z");
    expect(dayIso("2026-12-27T00:00:00.000Z")).toBe("2026-12-27T00:00:00.000Z");
  });
  it("never moves a time later and gives one key per day",()=>{
    expect(Date.parse(dayIso("2026-12-26T10:00:00Z"))).toBeLessThanOrEqual(Date.parse("2026-12-26T10:00:00Z"));
    expect(dayIso("2026-12-26T01:00:00Z")).toBe(dayIso("2026-12-26T22:00:00Z"));
  });
});
