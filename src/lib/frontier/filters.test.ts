import {describe,expect,it} from "vitest";
import {filterDefinition,filterLabel} from "./filters";

describe("filterDefinition",()=>{
  it("returns the current taxonomy's definition for a failure mode",()=>{
    expect(filterLabel("mode","destructive-action")).toBe("Destructive action");
    expect(filterDefinition("mode","destructive-action")).toMatch(/deleted, overwrote or disabled/);
  });
  it("returns null where there is no definition",()=>{
    expect(filterDefinition("status","verified")).toBeNull();
    expect(filterDefinition("mode","no-such-mode")).toBeNull();
  });
});
