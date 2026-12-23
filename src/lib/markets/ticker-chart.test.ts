import {describe,expect,it} from "vitest";
import {calculateTickerChange,selectTrailingMinutes} from "./ticker-chart";

describe("ticker chart calculations",()=>{
  const points=[{timestamp:0,value:100},{timestamp:60*60_000,value:105},{timestamp:2*60*60_000,value:110},{timestamp:3*60*60_000,value:108}];

  it("selects only the requested trailing intraday window",()=>{
    expect(selectTrailingMinutes(points,60)).toEqual(points.slice(2));
    expect(selectTrailingMinutes(points,180)).toEqual(points);
  });

  it("calculates a finite return and direction",()=>{
    expect(calculateTickerChange(points)).toEqual({currentPrice:108,changePercent:8,direction:"up"});
    expect(calculateTickerChange([{timestamp:0,value:100},{timestamp:1,value:90}])?.direction).toBe("down");
  });

  it("rejects missing, zero-base, and non-finite inputs",()=>{
    expect(calculateTickerChange([])).toBeNull();
    expect(calculateTickerChange([{timestamp:0,value:0},{timestamp:1,value:1}])).toBeNull();
    expect(selectTrailingMinutes(points,Number.NaN)).toEqual([]);
  });
});
