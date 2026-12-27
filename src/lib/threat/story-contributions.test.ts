import {describe,expect,it} from "vitest";
import type {StoryContribution} from "./engine";
import {contributionsByStory} from "./story-contributions";

const part=(newsItemId:string,category:StoryContribution["category"],contribution:number):StoryContribution=>({
  newsItemId,classificationId:`c-${newsItemId}`,title:`Story ${newsItemId}`,url:`https://example.com/${newsItemId}`,sourceName:"Example",
  category,severity:3,stage:"reported_incident",severityWeight:5,stageWeight:1,sourceWeight:1,ageDays:1,decay:.8,contribution,
}) as StoryContribution;

describe("contributionsByStory",()=>{
  it("shows each story once, with its parts summed and the largest total first",()=>{
    const out=contributionsByStory([part("a","cyber_systems",1),part("b","cyber_systems",1.5),part("a","surveillance_tracking",.75)]);
    expect(out.map((story)=>[story.newsItemId,story.total])).toEqual([["a",1.75],["b",1.5]]);
    expect(out[0].parts.map((p)=>p.category)).toEqual(["cyber_systems","surveillance_tracking"]);
  });
  it("keeps to the limit",()=>{
    expect(contributionsByStory([part("a","cyber_systems",1),part("b","cyber_systems",2),part("c","cyber_systems",3)],2).map((story)=>story.newsItemId)).toEqual(["c","b"]);
  });
});
