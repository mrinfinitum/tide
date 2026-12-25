import {describe,expect,it} from "vitest";
import {displayableNewsImage} from "./image-hosts";

describe("displayableNewsImage",()=>{
  it("allows listed publisher image paths, with or without a query",()=>{
    expect(displayableNewsImage("https://i.guim.co.uk/img/media/abc/master/1.jpg?width=700")).not.toBeNull();
    expect(displayableNewsImage("https://storage.googleapis.com/gweb-uniblog-publish-prod/images/a.jpg")).not.toBeNull();
  });
  it("refuses other hosts, other paths on a listed host, plain http and odd ports",()=>{
    expect(displayableNewsImage("https://example.com/a.jpg")).toBeNull();
    expect(displayableNewsImage("https://storage.googleapis.com/someone-else/a.jpg")).toBeNull();
    expect(displayableNewsImage("http://i.guim.co.uk/img/a.jpg")).toBeNull();
    expect(displayableNewsImage("https://i.guim.co.uk:8443/img/a.jpg")).toBeNull();
    expect(displayableNewsImage(null)).toBeNull();
    expect(displayableNewsImage("not a url")).toBeNull();
  });
});
