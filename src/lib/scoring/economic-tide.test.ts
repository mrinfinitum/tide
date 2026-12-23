import {describe,expect,it} from "vitest";
import {SCORE_DEFINITIONS} from "./definitions";
import {calculateCompositeScore} from "./engine";
import {classifyRegime} from "./regime";

const current={liquidity:64,inflation:75,labor:58,housing:39,risk:69,financial:58};

describe("Economic Tide Score",()=>{
  it("calculates an exactly explainable bounded score",()=>{const score=calculateCompositeScore(SCORE_DEFINITIONS["economic-tide"],current,"2026-08-27T00:00:00Z");expect(score?.score).toBe(63);expect(score?.contributions.reduce((sum,item)=>sum+item.contribution,50)).toBe(score?.score);});
  it("maps the current component shape to risk-on",()=>{expect(classifyRegime(current).regime).toBe("Risk-On");});
  it("does not classify below minimum score coverage",()=>{expect(calculateCompositeScore(SCORE_DEFINITIONS["economic-tide"],{...current,liquidity:null,risk:null},"2026-08-27T00:00:00Z")).toBeNull();});
});
