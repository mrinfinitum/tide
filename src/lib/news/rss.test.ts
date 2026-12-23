import {describe,expect,it} from "vitest";
import {parseAiNewsFeed} from "./rss";

describe("parseAiNewsFeed",()=>{
  it("validates, cleans, and normalizes RSS items",()=>{
    const xml=`<rss><channel><item><title>AI &amp; power</title><link>https://example.com/one</link><pubDate>Wed, 26 Aug 2026 15:00:00 GMT</pubDate><description><![CDATA[<p>A <strong>new</strong> build.</p>]]></description></item><item><title>No link</title><pubDate>Wed, 26 Aug 2026 15:00:00 GMT</pubDate></item></channel></rss>`;
    expect(parseAiNewsFeed(xml,"Test")).toEqual([{id:"Test:https://example.com/one",title:"AI & power",url:"https://example.com/one",source:"Test",publishedAt:"2026-08-26T15:00:00.000Z",summary:"A new build."}]);
  });

  it("returns no data for a malformed feed",()=>{
    expect(parseAiNewsFeed("<not-rss />","Test")).toEqual([]);
  });
});
