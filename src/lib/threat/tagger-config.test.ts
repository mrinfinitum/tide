import {describe,expect,it} from "vitest";
import {CLASSIFIER_PROMPT_VERSION} from "./classification-schema";
import {KEYWORD_TAGGER_VERSION} from "./keyword-tagger";
import {activeTagger} from "./tagger-config";

describe("activeTagger",()=>{
  it("defaults to the free keyword tagger",()=>{
    expect(activeTagger({})).toMatchObject({kind:"keywords",version:KEYWORD_TAGGER_VERSION});
    expect(activeTagger({THREAT_TAGGER:"something-else"}).kind).toBe("keywords");
  });
  it("uses Claude only when explicitly switched on",()=>{
    expect(activeTagger({THREAT_TAGGER:" Claude "})).toMatchObject({kind:"claude",version:CLASSIFIER_PROMPT_VERSION});
  });
  it("keeps keyword and Claude versions apart",()=>{
    expect(KEYWORD_TAGGER_VERSION).not.toBe(CLASSIFIER_PROMPT_VERSION);
  });
});
