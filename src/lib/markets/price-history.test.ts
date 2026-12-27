import {describe,expect,it} from "vitest";
import {parsePriceRows,priceHistory,priceStale} from "./price-history";

const day=(offset:number)=>new Date(Date.UTC(2025,11,26)+offset*86_400_000).toISOString().slice(0,10);
// 366 daily points, 2025-12-26 to 2026-12-26: price 100 a year ago rising by 1 a day, with one dip.
const rows=Array.from({length:366},(_,i)=>({asset:"eth",time:`${day(i)}T00:00:00.000000000Z`,PriceUSD:String(i===100?50:100+i)}));

describe("parsePriceRows",()=>{
  it("keeps dated positive prices, oldest first",()=>{
    const points=parsePriceRows([{time:"2026-01-02T00:00:00Z",PriceUSD:"2"},{time:"2026-01-01T00:00:00Z",PriceUSD:"1"},{time:"2026-01-03T00:00:00Z",PriceUSD:"x"},{time:"2026-01-04T00:00:00Z"}]);
    expect(points).toEqual([{date:"2026-01-01",price:1},{date:"2026-01-02",price:2}]);
  });
});

describe("priceHistory",()=>{
  const history=priceHistory(parsePriceRows(rows))!;
  it("reads the latest price and the changes over 30 days and a year",()=>{
    expect(history.latest).toEqual({date:"2026-12-26",price:465});
    expect(history.change30d).toBeCloseTo((465-435)/435*100);
    expect(history.change1y).toBeCloseTo(365);
  });
  it("finds the year's high and low with their dates",()=>{
    expect(history.high).toEqual({date:"2026-12-26",price:465});
    expect(history.low).toEqual({date:day(100),price:50});
  });
  it("gives no change when the history is too short",()=>{
    const short=priceHistory(parsePriceRows(rows.slice(-20)))!;
    expect(short.change30d).toBeNull();
    expect(short.change1y).toBeNull();
    expect(priceHistory([])).toBeNull();
  });
  it("flags a history that stopped updating",()=>{
    expect(priceStale(history,new Date("2026-12-27T12:00:00Z"))).toBe(false);
    expect(priceStale(history,new Date("2027-01-02T12:00:00Z"))).toBe(true);
  });
});
