import {describe,expect,it} from "vitest";
import {classifyRegime} from "./regime";

const base={liquidity:60,inflation:60,labor:55,housing:50,risk:55,financial:55};

describe("regime classification",()=>{
  it("classifies systemic crisis deterministically",()=>{expect(classifyRegime({...base,liquidity:20,labor:20,risk:15}).regime).toBe("Crisis");});
  it("classifies a balanced goldilocks environment",()=>{expect(classifyRegime({...base,liquidity:68,inflation:75,labor:62,housing:52,risk:72,financial:65}).regime).toBe("Goldilocks");});
  it("classifies constructive risk conditions without overstating broad growth",()=>{const result=classifyRegime({...base,liquidity:64,inflation:75,labor:58,housing:39,risk:69,financial:58});expect(result.regime).toBe("Risk-On");expect(result.rule).toBe("constructive-risk-and-financial-conditions");expect(result.explanation).toContain("housing remains the main headwind");});
  it("returns neutral when critical data is missing",()=>{expect(classifyRegime({...base,liquidity:null}).rule).toBe("insufficient-coverage");});
});
