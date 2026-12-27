import {describe,expect,it} from "vitest";
import {parseShareQuote,quoteStale} from "./share-quote";

// Shapes as in Finnhub's documented examples (https://finnhub.io/docs/api/quote, /company-basic-financials).
const metric={"52WeekHigh":310.43,"52WeekLow":149.22,"52WeekHighDate":"2026-09-02","52WeekLowDate":"2026-01-14"};
const fetchedAt="2026-12-27T12:00:00.000Z";

describe("parseShareQuote",()=>{
  it("reads the price, the day's change and the 52-week range",()=>{
    const quote=parseShareQuote("AAPL",{c:261.74,d:0.5,dp:0.19,pc:261.24,t:1798128000},metric,fetchedAt)!;
    expect(quote.price).toBe(261.74);
    expect(quote.change).toBe(0.5);
    expect(quote.changePercent).toBe(0.19);
    expect(quote.asOf).toBe("2026-12-24T16:00:00.000Z");
    expect(quote.week52).toEqual({high:310.43,low:149.22,highDate:"2026-09-02",lowDate:"2026-01-14"});
    expect(quote.rangePosition).toBeCloseTo((261.74-149.22)/(310.43-149.22));
  });
  it("works out the change from the previous close when the provider leaves it out",()=>{
    const quote=parseShareQuote("X",{c:110,pc:100},{},fetchedAt)!;
    expect(quote.change).toBeCloseTo(10);
    expect(quote.changePercent).toBeCloseTo(10);
    expect(quote.week52).toBeNull();
    expect(quote.asOf).toBeNull();
  });
  it("gives nothing for an unknown symbol, which Finnhub answers with zeros",()=>{
    expect(parseShareQuote("NOPE",{c:0,d:null,dp:null,pc:0,t:0},{},fetchedAt)).toBeNull();
  });
  it("keeps the range marker on the bar when the price has moved past the range",()=>{
    expect(parseShareQuote("X",{c:400,pc:390},metric,fetchedAt)!.rangePosition).toBe(1);
  });
});

describe("quoteStale",()=>{
  it("allows a long weekend and flags anything older",()=>{
    const quote=parseShareQuote("X",{c:10,pc:9,t:Date.parse("2026-12-24T21:00:00Z")/1000},{},fetchedAt)!;
    expect(quoteStale(quote,new Date("2026-12-28T12:00:00Z"))).toBe(false);
    expect(quoteStale(quote,new Date("2026-12-30T12:00:00Z"))).toBe(true);
  });
});
