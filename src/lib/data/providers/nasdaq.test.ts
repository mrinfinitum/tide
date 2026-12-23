import {describe,expect,it} from "vitest";
import {calculateNasdaqReturns,interpretNasdaqMomentum} from "../../markets/nasdaq-calculations";

describe("Nasdaq return calculations",()=>{
  const rows=[{date:"07/28/2026",close:"$100.00"},{date:"05/28/2026",close:"$80.00"}];
  it("calculates one- and three-month returns from verified closes",()=>{const result=calculateNasdaqReturns(120,rows,new Date("2026-08-27T00:00:00Z"));expect(result.oneMonth).toBe(20);expect(result.threeMonth).toBe(50);});
  it("returns null rather than NaN when current price is missing",()=>{expect(calculateNasdaqReturns(null,rows,new Date("2026-08-27T00:00:00Z"))).toEqual({oneMonth:null,threeMonth:null});});
  it("returns null for a missing comparison period",()=>{const result=calculateNasdaqReturns(120,[],new Date("2026-08-27T00:00:00Z"));expect(result.oneMonth).toBeNull();expect(result.threeMonth).toBeNull();});
  it("keeps momentum insight conditional on verified history",()=>{expect(interpretNasdaqMomentum("AI accelerators",null).trend).toBe("Unavailable");expect(interpretNasdaqMomentum("AI accelerators",12).insight).toContain("Watch whether operating results");});
});
