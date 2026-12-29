import {describe,expect,it} from "vitest";
import {parseAiNewsFeed} from "./rss";

describe("parseAiNewsFeed",()=>{
  it("validates, cleans, and normalizes RSS items",()=>{
    const xml=`<rss><channel><item><title>AI &amp; power</title><link>https://example.com/one</link><pubDate>Wed, 26 Aug 2026 15:00:00 GMT</pubDate><description><![CDATA[<p>A <strong>new</strong> build.</p>]]></description></item><item><title>No link</title><pubDate>Wed, 26 Aug 2026 15:00:00 GMT</pubDate></item></channel></rss>`;
    expect(parseAiNewsFeed(xml,"Test")).toEqual([{id:"Test:https://example.com/one",title:"AI & power",url:"https://example.com/one",source:"Test",publishedAt:"2026-08-26T15:00:00.000Z",summary:"A new build."}]);
  });

  it("keeps the post's own feed picture and drops WordPress's \"appeared first on\" line",()=>{
    const xml=`<rss xmlns:media="http://search.yahoo.com/mrss/"><channel><item><title>Chips</title><link>https://example.com/two</link><pubDate>Wed, 26 Aug 2026 15:00:00 GMT</pubDate><description>The post Chips appeared first on Example News.</description><media:content url="https://example.com/a.jpg" medium="image" width="1200"/></item></channel></rss>`;
    expect(parseAiNewsFeed(xml,"Test")).toEqual([{id:"Test:https://example.com/two",title:"Chips",url:"https://example.com/two",source:"Test",publishedAt:"2026-08-26T15:00:00.000Z",summary:"",image:"https://example.com/a.jpg"}]);
  });

  it("returns no data for a malformed feed",()=>{
    expect(parseAiNewsFeed("<not-rss />","Test")).toEqual([]);
  });
});
