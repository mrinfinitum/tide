import {describe,expect,it} from "vitest";
import {liveStale,parseCoinbaseTicker,parseFinnhubCandles,parseFinnhubLive} from "./live-quote";

const fetchedAt="2026-12-30T15:00:05.000Z";

describe("parseCoinbaseTicker",()=>{
  it("reads the price and trade time",()=>{
    expect(parseCoinbaseTicker("coin:sol",{price:"187.42",time:"2026-12-30T15:00:01.123456Z"},fetchedAt))
      .toEqual({key:"coin:sol",price:187.42,asOf:"2026-12-30T15:00:01.123Z",fetchedAt,source:"Coinbase Exchange"});
  });
  it("gives nothing without a positive price or a time",()=>{
    expect(parseCoinbaseTicker("coin:sol",{price:"0",time:"2026-12-30T15:00:01Z"},fetchedAt)).toBeNull();
    expect(parseCoinbaseTicker("coin:sol",{price:"abc",time:"2026-12-30T15:00:01Z"},fetchedAt)).toBeNull();
    expect(parseCoinbaseTicker("coin:sol",{price:"1"},fetchedAt)).toBeNull();
  });
});

describe("parseFinnhubLive",()=>{
  it("reads the price and its unix time",()=>{
    expect(parseFinnhubLive("stock:AAPL",{c:251.3,t:1798642800},fetchedAt))
      .toEqual({key:"stock:AAPL",price:251.3,asOf:new Date(1798642800*1000).toISOString(),fetchedAt,source:"Finnhub"});
  });
  it("treats Finnhub's zeros for an unknown symbol as no quote",()=>{
    expect(parseFinnhubLive("stock:ZZZZ",{c:0,t:0},fetchedAt)).toBeNull();
  });
});

describe("parseFinnhubCandles",()=>{
  const t=(date:string)=>Date.parse(`${date}T00:00:00Z`)/1000;
  it("turns closes and times into dated points, oldest first",()=>{
    expect(parseFinnhubCandles({s:"ok",c:[11,10],t:[t("2026-12-29"),t("2026-12-26")]}))
      .toEqual([{date:"2026-12-26",price:10},{date:"2026-12-29",price:11}]);
  });
  it("gives nothing for no_data, mismatched arrays or a bad value",()=>{
    expect(parseFinnhubCandles({s:"no_data"})).toEqual([]);
    expect(parseFinnhubCandles({s:"ok",c:[1,2],t:[t("2026-12-29")]})).toEqual([]);
    expect(parseFinnhubCandles({s:"ok",c:[1,null],t:[t("2026-12-28"),t("2026-12-29")]})).toEqual([]);
  });
});

describe("liveStale",()=>{
  it("flags prices older than 30 minutes",()=>{
    const quote={key:"coin:btc",price:1,asOf:"2026-12-30T14:00:00Z",fetchedAt,source:"Coinbase Exchange" as const};
    expect(liveStale(quote,new Date("2026-12-30T14:29:00Z"))).toBe(false);
    expect(liveStale(quote,new Date("2026-12-30T14:31:00Z"))).toBe(true);
  });
});
