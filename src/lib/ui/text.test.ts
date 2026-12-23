import {describe,expect,it} from "vitest";
import {sentenceCase} from "./text";

describe("sentenceCase",()=>{
  it("converts all-caps labels and keeps acronyms",()=>{
    expect(sentenceCase("SLOW EXPANSION")).toBe("Slow expansion");
    expect(sentenceCase("AI BUILDOUT ACCELERATING")).toBe("AI buildout accelerating");
    expect(sentenceCase("FAVORABLE · HIGH RISK")).toBe("Favorable · high risk");
  });
  it("leaves mixed-case text alone",()=>{
    expect(sentenceCase("Risk-On")).toBe("Risk-On");
  });
});
