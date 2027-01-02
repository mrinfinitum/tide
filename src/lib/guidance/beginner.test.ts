import {describe,expect,it} from "vitest";
import {buildEconomyBrief,buildScoreBrief,buildUnavailableScoreBrief} from "./beginner";

describe("beginner guidance",()=>{
  it("turns a score into plain-English context without a buy command",()=>{const brief=buildScoreBrief("liquidity",{score:72,state:"Expanding",tone:"positive"});expect(brief.summary).toContain("supportive");expect(brief.meaning).toContain("not as a command");});
  it("summarizes an economy from provided metric tones",()=>{const brief=buildEconomyBrief({Labor:[{id:"a",label:"A",value:"1",trend:"Up",direction:"up",tone:"positive"}],Inflation:[{id:"b",label:"B",value:"1",trend:"Down",direction:"down",tone:"positive"}]});expect(brief.state).toBe("SLOW EXPANSION");});
  it("describes a missing score as unavailable instead of inventing a reading",()=>{const brief=buildUnavailableScoreBrief("markets");expect(brief.state).toBe("DATA UNAVAILABLE");expect(brief.tone).toBe("neutral");expect(brief.meaning).not.toMatch(/\d+\/100/);});
});
