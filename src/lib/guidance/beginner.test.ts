import {describe,expect,it} from "vitest";
import {buildEconomyBrief,buildInvestmentPlaybook,buildScoreBrief,buildUnavailableScoreBrief} from "./beginner";
import type {TodayDashboard} from "../types/dashboard";

const dashboard=(score:number):TodayDashboard=>({asOf:"Test",regime:{label:score>=65?"Risk-On":score<45?"Risk-Off":"Neutral",description:"Test",confidence:80,score,tone:score>=65?"positive":score<45?"negative":"neutral"},tides:[{id:"risk",label:"Risk",score,state:"Test",direction:"flat",tone:score>=65?"positive":score<45?"negative":"neutral",detail:"Test"},{id:"inflation",label:"Inflation",score:70,state:"Cooling",direction:"down",tone:"positive",detail:"Test"},{id:"housing",label:"Housing",score:40,state:"Cooling",direction:"down",tone:"negative",detail:"Test"}]});

describe("beginner guidance",()=>{
  it("turns a score into plain-English context without a buy command",()=>{const brief=buildScoreBrief("liquidity",{score:72,state:"Expanding",tone:"positive"});expect(brief.summary).toContain("supportive");expect(brief.meaning).toContain("not as a command");});
  it("changes deployment posture deterministically",()=>{expect(buildInvestmentPlaybook(dashboard(70),null).actions[1].state).toBe("GRADUAL DEPLOYMENT");expect(buildInvestmentPlaybook(dashboard(35),null).actions[1].state).toBe("PRESERVE FLEXIBILITY");});
  it("never invents a gold signal",()=>{expect(buildInvestmentPlaybook(dashboard(70),null).assets.find((asset)=>asset.asset==="Gold")?.state).toBe("DATA LIMITED");});
  it("summarizes an economy from provided metric tones",()=>{const brief=buildEconomyBrief({Labor:[{id:"a",label:"A",value:"1",trend:"Up",direction:"up",tone:"positive"}],Inflation:[{id:"b",label:"B",value:"1",trend:"Down",direction:"down",tone:"positive"}]});expect(brief.state).toBe("SLOW EXPANSION");});
  it("describes a missing score as unavailable instead of inventing a reading",()=>{const brief=buildUnavailableScoreBrief("markets");expect(brief.state).toBe("DATA UNAVAILABLE");expect(brief.tone).toBe("neutral");expect(brief.meaning).not.toMatch(/\d+\/100/);});
});
