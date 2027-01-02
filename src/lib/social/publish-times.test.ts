import {readFileSync} from "node:fs";
import {describe,expect,it} from "vitest";
import {FIRST_RUN_HOUR,LAST_RUN_HOUR,runFor,runWindow,scheduleProblem} from "./publish-times";

const run=(iso:string)=>runFor(iso).toISOString();
describe("timer runs",()=>{
  it("match the schedule set in vercel.json",()=>{
    const s=JSON.parse(readFileSync("vercel.json","utf8")).schedules["social-publish"];
    expect(s).toEqual({schedule:`0 ${FIRST_RUN_HOUR}-${LAST_RUN_HOUR} * * *`,timezone:"America/Chicago",path:"/api/jobs/social-publish",requestMethod:"GET"});
  });
  it("send a post on its hour, or the next one, in winter and summer",()=>{
    expect(run("2027-01-18T12:00:00-06:00")).toBe("2027-01-18T18:00:00.000Z");
    expect(run("2027-07-18T12:00:00-05:00")).toBe("2027-07-18T17:00:00.000Z");
    expect(run("2027-01-18T12:01:00-06:00")).toBe("2027-01-18T19:00:00.000Z");
    expect(run("2027-01-18T21:30:00-06:00")).toBe("2027-01-19T14:00:00.000Z");
  });
  it("say the window in Central time",()=>expect(runWindow("2027-01-18T18:00:00Z")).toBe("Mon, Jan 18, between 12:00 PM and 12:15 PM Central"));
});
it("schedules only future times the timer covers",()=>{
  const now=new Date("2027-01-18T17:00:00Z");
  expect(scheduleProblem("2027-01-18T18:00:00Z",now)).toBeNull();
  expect(scheduleProblem("2027-01-19T03:00:00Z",now)).toBeNull();
  expect(scheduleProblem("2027-01-18T16:00:00Z",now)).toMatch(/passed/);
  expect(scheduleProblem("2027-01-19T05:00:00Z",now)).toMatch(/between 8 AM and 9 PM/);
});
