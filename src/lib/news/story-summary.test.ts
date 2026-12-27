import {describe,expect,it} from "vitest";
import {storySummary} from "./story-summary";

const headline="Elon Musk says 2027 will be super weird";
const page={text:"Musk told an interviewer that robots and AI would reshape work next year, &amp; more.",readAt:"2026-12-27T11:55:00Z"};

describe("storySummary",()=>{
  it("prefers the classifier's sentence, then the feed's summary, then the article page",()=>{
    expect(storySummary({headline,neutralSummary:"Musk predicted rapid change in 2027.",feedSummary:"A feed summary that adds detail.",pageDescription:page})?.source).toBe("classifier");
    expect(storySummary({headline,neutralSummary:null,feedSummary:"A feed summary that adds detail.",pageDescription:page})?.source).toBe("feed");
    expect(storySummary({headline,feedSummary:null,pageDescription:page})).toEqual({text:"Musk told an interviewer that robots and AI would reshape work next year, & more.",source:"page",readAt:page.readAt});
  });
  it("skips summaries that only repeat the headline",()=>{
    expect(storySummary({headline,feedSummary:"Elon Musk says 2027 will be super weird - Some Site",pageDescription:page})?.source).toBe("page");
    expect(storySummary({headline,feedSummary:"Elon Musk says 2027 will be super weird"})).toBeNull();
  });
  it("returns null when there is nothing to show",()=>{
    expect(storySummary({headline})).toBeNull();
    expect(storySummary({headline,feedSummary:"",pageDescription:null})).toBeNull();
  });
});
