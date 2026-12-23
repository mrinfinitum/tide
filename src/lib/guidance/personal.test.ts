import {describe,expect,it} from "vitest";
import {buildPersonalGuide} from "./personal";
import {personalPreferencesSchema,type PersonalPreferences} from "./preferences";
import type {GuideMarketContext} from "./types";

const preferences:PersonalPreferences={timeHorizon:"8-plus-years",goal:"long-term-growth",lossTolerance:"high",emergencySavings:"funded",highInterestDebt:"none",contributionStyle:"both",liquidityNeed:"5-plus-years"};
const marketContext=(economicScore:number|null=72,bitcoinScore:number|null=80):GuideMarketContext=>({
  economic:{label:"Economic Tide score",score:economicScore,state:economicScore===null?"Unavailable":"Supportive",source:"Test economic score v1",observedAt:"2026-09-14"},
  bitcoin:{label:"Bitcoin opportunity score",score:bitcoinScore,state:bitcoinScore===null?"Unavailable":"Favorable",source:"Test Bitcoin score v1",observedAt:"2026-09-14"},
});
const find=(guide:ReturnType<typeof buildPersonalGuide>,label:string)=>guide.conclusions.find((item)=>item.label===label);

describe("personal guide",()=>{
  it("allows emergency savings and high-interest debt to override favorable markets",()=>{
    const guide=buildPersonalGuide({...preferences,emergencySavings:"not-started",highInterestDebt:"yes"},marketContext(90,95));
    expect(guide.state).toBe("FOUNDATION FIRST");
    expect(find(guide,"Recurring contributions")?.state).toBe("FOUNDATION BEFORE NEW RISK");
    expect(find(guide,"Lump-sum deployment")?.state).toBe("KEEP CASH UNCOMMITTED");
    expect(find(guide,"Speculative risk")?.state).toBe("NOT A FIT RIGHT NOW");
  });

  it("does not let a high Bitcoin score override low loss tolerance",()=>{
    const guide=buildPersonalGuide({...preferences,lossTolerance:"low"},marketContext(75,95));
    expect(find(guide,"Speculative risk")?.state).toBe("NOT A FIT RIGHT NOW");
  });

  it("lets verified market context change pacing only after guardrails pass",()=>{
    const supportive=buildPersonalGuide(preferences,marketContext(70,60));
    const weak=buildPersonalGuide(preferences,marketContext(40,60));
    expect(find(supportive,"Lump-sum deployment")?.state).toBe("STAGE GRADUALLY");
    expect(find(weak,"Lump-sum deployment")?.state).toBe("KEEP FLEXIBILITY");
  });

  it("makes short horizons and the selected funding method materially affect guidance",()=>{
    const guide=buildPersonalGuide({...preferences,timeHorizon:"under-3-years",contributionStyle:"recurring"},marketContext());
    expect(find(guide,"Goal and risk fit")?.state).toBe("RECONCILE GOAL AND RISK");
    expect(find(guide,"Lump-sum deployment")?.state).toBe("NOT YOUR CURRENT METHOD");
  });

  it("shows personal and timestamped market evidence for every conclusion",()=>{
    const guide=buildPersonalGuide(preferences,marketContext());
    for(const item of guide.conclusions){
      expect(item.personalEvidence.length).toBeGreaterThan(0);
      expect(item.marketEvidence.length).toBeGreaterThan(0);
      expect(item.marketEvidence[0].source).toContain("Test");
      expect(item.marketEvidence[0].observedAt).toBe("2026-09-14");
    }
  });

  it("rejects incomplete or expanded preference payloads",()=>{
    expect(personalPreferencesSchema.safeParse({...preferences,timeHorizon:undefined}).success).toBe(false);
    expect(personalPreferencesSchema.safeParse({...preferences,exactNetWorth:1_000_000}).success).toBe(false);
  });
});
