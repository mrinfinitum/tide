import {describe,expect,it} from "vitest";
import {DESCRIPTION_MAX,TITLE_MAX,clampText,pageMetadata} from "./seo";

describe("clampText",()=>{
  it("leaves short text alone and tidies spaces",()=>expect(clampText("  Short   text ",50)).toBe("Short text"));
  it("cuts on a word boundary with an ellipsis",()=>{
    const out=clampText("The quick brown fox jumps over the lazy dog again and again",30);
    expect(out.length).toBeLessThanOrEqual(30);
    expect(out.endsWith("…")).toBe(true);
    expect(out).toBe("The quick brown fox jumps…");
  });
  it("drops trailing punctuation before the ellipsis",()=>expect(clampText("Alpha beta, gamma delta epsilon zeta",19)).toBe("Alpha beta, gamma…"));
});

describe("pageMetadata",()=>{
  const long="x ".repeat(200);
  const meta=pageMetadata({title:"A very long record title that goes on and on about an incident in detail",description:long,path:"/records/REC-1"});
  it("sets canonical, og:url and a page-specific share title",()=>{
    expect(meta.alternates?.canonical).toBe("/records/REC-1");
    const og=meta.openGraph as {url:string;title:string};
    expect(og.url.endsWith("/records/REC-1")).toBe(true);
    expect(og.title).toContain("A very long record title");
  });
  it("keeps title and description inside what search shows",()=>{
    expect(String(meta.title).length+" · Frontier Drift".length).toBeLessThanOrEqual(TITLE_MAX);
    expect(String(meta.description).length).toBeLessThanOrEqual(DESCRIPTION_MAX);
  });
  it("always carries the share image, which pages no longer inherit",()=>{
    expect((meta.openGraph as {images:{url:string}[]}).images[0].url).toBe("/opengraph-image");
  });
  it("marks noindex pages as follow so links still count",()=>{
    expect(pageMetadata({title:"t",description:"d",path:"/x",noindex:true}).robots).toEqual({index:false,follow:true});
  });
});
