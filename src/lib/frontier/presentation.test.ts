import {describe,expect,it} from "vitest";
import {readableDate,readableTimestamp,taxonomyLabel} from "./presentation";

describe("readable dates", () => {
  it("formats each ISO precision", () => {
    expect(readableDate("2045")).toBe("2045");
    expect(readableDate("2026-12")).toBe("December 2026");
    expect(readableDate("2025-07-08")).toBe("8 July 2025");
  });
  it("returns anything it does not understand unchanged", () => {
    expect(readableDate("2026-13")).toBe("2026-13");
    expect(readableDate("soon")).toBe("soon");
  });
  it("formats retrieval timestamps in UTC", () => {
    expect(readableTimestamp("2026-12-24T04:40:38Z")).toBe("24 December 2026, 04:40 UTC");
  });
});

describe("taxonomy labels", () => {
  it("uses the taxonomy label and falls back to the code", () => {
    expect(taxonomyLabel("v2026.1","T2-cascade")).toBe("T2 · Cascade");
    expect(taxonomyLabel("v2026.1","not-a-code")).toBe("not-a-code");
  });
});
