import {describe,expect,it} from "vitest";
import {detectStage,KEYWORD_MAX_SEVERITY,tagStory} from "./keyword-tagger";

describe("keyword tagger",()=>{
  it("ignores stories that do not mention AI",()=>{
    const result=tagStory({title:"Retailer announces layoffs of 2,000 workers",summary:"Store closures continue.",sourceKind:"press"});
    expect(result.relevant).toBe(false);
    expect(result.signals).toEqual([]);
    expect(result.harmTarget).toBe("none");
  });

  it("tags AI-driven layoffs as a jobs signal with an explainable rationale",()=>{
    const result=tagStory({title:"Bank lays off 4,000 staff as AI replaces workers in back office",summary:null,sourceKind:"press"});
    expect(result.relevant).toBe(true);
    expect(result.signals[0].category).toBe("labor_displacement");
    expect(result.signals[0].rationale).toContain("layoffs");
    expect(result.signals[0].rationale).toContain("replacing workers");
    expect(result.economicRelevance).toBe("high");
    expect(result.harmTarget).toBe("humans");
    expect(result.domains).toContain("finance_economy");
  });

  it("never exceeds the keyword severity cap",()=>{
    const result=tagStory({title:"AI deepfake scam impersonation hits millions, victims confirmed",summary:"Voice cloning fraud and disinformation spread nationwide.",sourceKind:"breaking"});
    expect(result.signals.length).toBeGreaterThan(0);
    for(const signal of result.signals)expect(signal.severity).toBeLessThanOrEqual(KEYWORD_MAX_SEVERITY);
    expect(result.signals[0]).toMatchObject({category:"misinformation",severity:3});
  });

  it("requires a headline hit or two distinct phrases before tagging a category",()=>{
    const weak=tagStory({title:"New AI model tops benchmarks",summary:"Researchers say the model was red-teamed.",sourceKind:"company"});
    expect(weak.relevant).toBe(false);
    const strong=tagStory({title:"New AI model tops benchmarks",summary:"It was red-teamed for bioweapon uplift and deceptive behavior.",sourceKind:"company"});
    expect(strong.signals.map((signal)=>signal.category)).toContain("safety_control");
  });

  it("treats AI Incident Database stories as AI-related without a keyword",()=>{
    const result=tagStory({title:"Pedestrian killed by robotaxi in Phoenix",summary:null,sourceKind:"incident"});
    expect(result.relevant).toBe(true);
    expect(result.stage).toBe("confirmed_harm");
    expect(result.signals[0].category).toBe("physical_harm");
  });

  it("detects stages in priority order",()=>{
    expect(detectStage("Authors sue OpenAI over training data")).toBe("policy_response");
    expect(detectStage("Hackers breached the AI vendor")).toBe("reported_incident");
    expect(detectStage("Experts warn of AI risks")).toBe("warning");
    expect(detectStage("What AI might look like in 2040")).toBe("speculative");
  });

  it("is deterministic",()=>{
    const input={title:"FTC opens antitrust probe into Microsoft and OpenAI AI deal",summary:"Regulators examine market power.",sourceKind:"press" as const};
    expect(tagStory(input)).toEqual(tagStory(input));
    expect(tagStory(input).entities).toEqual(["OpenAI","Microsoft","FTC"]);
  });
});
