import {describe,expect,it} from "vitest";
import {citationProblem,type Citation} from "./citations";

const src=(url:string,extra:Partial<Citation>={}):Citation=>({name:"S",url,publishedAt:"2026-12-17",...extra});

describe("citationProblem",()=>{
  it("accepts a reported fact with a primary source",()=>expect(citationProblem([src("https://nvidianews.nvidia.com/a",{primary:true})],"reported","2026-12-27")).toBeNull());
  it("accepts a reported fact from two publishers",()=>expect(citationProblem([src("https://reuters.com/x"),src("https://www.cnbc.com/y")],"reported","2026-12-27")).toBeNull());
  it("rejects a reported fact on one publisher's word, even cited twice",()=>expect(citationProblem([src("https://a.com/x"),src("https://www.a.com/y")],"reported","2026-12-27")).toMatch(/one publisher/));
  it("lets an unverified fact stand on one source",()=>expect(citationProblem([src("https://a.com/x")],"unverified","2026-12-27")).toBeNull());
  it("rejects no source",()=>expect(citationProblem([],"unverified","2026-12-27")).toBe("no source"));
  it("rejects social posts",()=>{
    expect(citationProblem([src("https://www.instagram.com/p/DhLcEACiOid/")],"unverified","2026-12-27")).toMatch(/social/);
    expect(citationProblem([src("https://x.com/someone/status/1")],"unverified","2026-12-27")).toMatch(/social/);
  });
  it("rejects undated, insecure and future-dated sources",()=>{
    expect(citationProblem([src("https://a.com/x",{publishedAt:"Dec 17"})],"unverified","2026-12-27")).toMatch(/undated/);
    expect(citationProblem([src("http://a.com/x")],"unverified","2026-12-27")).toMatch(/https/);
    expect(citationProblem([src("https://a.com/x",{publishedAt:"2026-12-28"})],"unverified","2026-12-27")).toMatch(/after the check/);
  });
});
