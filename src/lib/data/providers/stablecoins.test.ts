import {describe,expect,it} from "vitest";
import {STABLECOIN_INDICATORS,TOTAL_SUPPLY_SYMBOL,chainSymbol,priceSymbol,supplySymbol,toObservations,totalObservations} from "./stablecoins";

const AT="2026-12-26T11:30:00Z";
const t=(date:string)=>`${date}T00:00:00.000000000Z`;

describe("stablecoin provider",()=>{
  it("maps assets to provider-neutral symbols and skips missing values",()=>{
    const out=toObservations([
      {asset:"usdt",time:t("2026-12-25"),SplyCur:"177040415991.87",ReferenceRateUSD:"0.9994"},
      {asset:"usdt",time:t("2026-12-26"),SplyCur:null,ReferenceRateUSD:"0.9992"},
      {asset:"usdc_eth",time:t("2026-12-25"),SplyCur:"46795078969.58"},
      {asset:"unknown",time:t("2026-12-25"),SplyCur:"1"},
      {asset:"dai",time:t("2026-12-25"),SplyCur:"not a number"},
    ],AT);
    expect(out.map((o)=>[o.symbol,o.observationDate])).toEqual([
      [supplySymbol("USDT"),"2026-12-25"],[priceSymbol("USDT"),"2026-12-25"],[priceSymbol("USDT"),"2026-12-26"],[chainSymbol("USDC","ETHEREUM"),"2026-12-25"],
    ]);
    expect(out[0]).toMatchObject({availableAt:AT,sourceTimestamp:t("2026-12-25"),releaseDate:null,revisionNumber:0});
  });
  it("totals the covered coins only on days every coin has a value",()=>{
    const out=toObservations([
      {asset:"usdt",time:t("2026-12-24"),SplyCur:"100"},{asset:"usdc",time:t("2026-12-24"),SplyCur:"50"},{asset:"dai",time:t("2026-12-24"),SplyCur:"5"},
      {asset:"usdt",time:t("2026-12-25"),SplyCur:"101"},{asset:"usdc",time:t("2026-12-25"),SplyCur:"51"},
      {asset:"pyusd_eth",time:t("2026-12-24"),SplyCur:"2"},
    ],AT);
    expect(totalObservations(out)).toEqual([expect.objectContaining({symbol:TOTAL_SUPPLY_SYMBOL,observationDate:"2026-12-24",value:155})]);
  });
  it("declares every symbol once",()=>{
    const symbols=STABLECOIN_INDICATORS.map((i)=>i.symbol);
    expect(new Set(symbols).size).toBe(symbols.length);
    expect(symbols).toContain(TOTAL_SUPPLY_SYMBOL);
  });
});
