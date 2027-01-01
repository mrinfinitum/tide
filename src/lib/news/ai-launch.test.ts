import {describe,expect,it} from "vitest";
import {AI_LAUNCH_SQL,isAiLaunchHeadline} from "./ai-launch";

describe("isAiLaunchHeadline",()=>{
  it.each([
    "SpaceXSI opens Grok 5 beta, claiming top results on SpaceX and Tesla engineering tests",
    "SpaceX launches Grok 5 beta: Elon Musk claims AI model beats Claude Opus 5.6 in engineering tests",
    "SpaceX Unveils Grok 5 in Beta; Musk Says “There Is Now a Clear Path to #1” - TipRanks",
    "OpenAI releases GPT-6.3 Astra to Plus subscribers",
    "Anthropic rolls out Claude Opus 5.6",
    "Google DeepMind introduces Gemini 4 Ultra - The Verge",
    "Meta AI debuts Llama 6 with a 2M-token window",
  ])("takes a lab launch: %s",(title)=>{expect(isAiLaunchHeadline(title)).toBe(true);});

  it.each([
    "SpaceX launches 24 Starlink satellites",
    "Is Grok 5 better than Claude and GPT? Not overall on independent tests",
    "Can you buy xAI stock? Not separately: Grok's maker is part of SpaceX",
    "Anthropic's partnership with Amazon deepens",
    "Musk Shares Radar Chart to Deny Grok 5 Distilled from Claude",
    "Apple releases iOS 27.2 with new emoji",
    "Claudette Colvin documentary released",
  ])("leaves out the rest: %s",(title)=>{expect(isAiLaunchHeadline(title)).toBe(false);});
});

describe("AI_LAUNCH_SQL",()=>{
  it("uses Postgres word boundaries and is built from the same lists as the JavaScript rule",()=>{
    expect(AI_LAUNCH_SQL.names.startsWith("\\m(?:")).toBe(true);
    expect(AI_LAUNCH_SQL.names.endsWith(")\\M")).toBe(true);
    expect(AI_LAUNCH_SQL.names).toContain("Grok");
    expect(AI_LAUNCH_SQL.words).toContain("roll\\s+out");
  });
});
