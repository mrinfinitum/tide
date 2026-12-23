import { describe, expect, it } from "vitest";
import { describeBtcOpportunity, interpretCost, interpretInflation, interpretLabor, interpretLiquidity } from "./interpretation";

describe("plain-language interpretation", () => {
  it("interprets cooling inflation", () => { expect(interpretInflation(-.2, -.4)).toBe("COOLING"); });
  it("interprets softening labor", () => { expect(interpretLabor(.2)).toBe("SOFTENING"); });
  it("interprets expanding liquidity", () => { expect(interpretLiquidity(3.1, .4)).toBe("EXPANDING"); });
  it("interprets easing real yields", () => { expect(interpretCost(-.12)).toBe("EASING"); });
  it("makes missing data explicit", () => { expect(interpretInflation(null, -.4)).toBe("UNAVAILABLE"); expect(interpretLabor(null)).toBe("UNAVAILABLE"); expect(interpretLiquidity(null, .4)).toBe("UNAVAILABLE"); });
  it("explains BTC opportunity from ranked deterministic contributions",()=>{expect(describeBtcOpportunity("Favorable",[{indicator:"Liquidity",contribution:4},{indicator:"Momentum",contribution:2},{indicator:"Valuation",contribution:-3}])).toBe("Bitcoin conditions are favorable. liquidity and momentum are supportive, while valuation remains a headwind.");});
});
