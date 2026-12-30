import {describe,expect,it} from "vitest";
import {MAX_ASSETS,assetKey,assetPick,cleanAssets,normalizeTicker,parseAssetKey,parseAssetPick} from "./assets";

describe("normalizeTicker",()=>{
  it("accepts US tickers with an optional share class",()=>{
    expect(normalizeTicker(" aapl ")).toBe("AAPL");
    expect(normalizeTicker("$nvda")).toBe("NVDA");
    expect(normalizeTicker("brk-b")).toBe("BRK.B");
    expect(normalizeTicker("BRK/B")).toBe("BRK.B");
  });
  it("refuses anything else",()=>{
    for(const bad of ["","TOOLONG","AA1","AAPL.ABC","../x","A B"])expect(normalizeTicker(bad)).toBeNull();
  });
});

describe("asset keys and cookie picks",()=>{
  it("round-trips coins and stocks",()=>{
    for(const key of ["coin:btc","stock:AAPL","stock:BRK.B"]){
      const asset=parseAssetKey(key)!;
      expect(assetKey(asset)).toBe(key);
      expect(parseAssetPick(assetPick(asset))).toEqual(asset);
    }
    expect(assetPick({kind:"stock",code:"BRK.B"})).toBe("$BRK_B");
    expect(assetPick({kind:"coin",code:"eth"})).toBe("*eth");
  });
  it("drops unknown coins and bad tickers",()=>{
    expect(parseAssetKey("coin:nope")).toBeNull();
    expect(parseAssetKey("stock:12")).toBeNull();
    expect(parseAssetKey("fund:VTI")).toBeNull();
    expect(parseAssetPick("*nope")).toBeNull();
    expect(parseAssetPick("openai")).toBeNull();
  });
  it("cleans a list: canonical, unique, capped",()=>{
    expect(cleanAssets(["stock:aapl","stock:AAPL","coin:btc","coin:nope"])).toEqual(["stock:AAPL","coin:btc"]);
    const many=Array.from({length:20},(_,i)=>`stock:${String.fromCharCode(65+i)}`);
    expect(cleanAssets(many)).toHaveLength(MAX_ASSETS);
  });
});
