import {describe,expect,it} from "vitest";
import {canonicalUrl,parseGdeltArticles,parseXmlFeed} from "./feeds";

describe("parseXmlFeed",()=>{
  it("parses RSS items and drops entries without a link or date",()=>{
    const xml=`<rss><channel>
      <item><title><![CDATA[AI &amp; jobs]]></title><link>https://example.com/a</link><pubDate>Mon, 21 Dec 2026 10:00:00 GMT</pubDate><description><![CDATA[<p>Layoffs <b>rise</b></p>]]></description></item>
      <item><title>No date</title><link>https://example.com/b</link></item>
      <item><title>Bad link</title><link>javascript:alert(1)</link><pubDate>Mon, 21 Dec 2026 10:00:00 GMT</pubDate></item>
    </channel></rss>`;
    expect(parseXmlFeed(xml)).toEqual([{title:"AI & jobs",url:"https://example.com/a",publishedAt:"2026-12-21T10:00:00.000Z",summary:"Layoffs rise"}]);
  });

  it("parses a single-item RSS channel",()=>{
    const xml=`<rss><channel><item><title>One</title><link>https://example.com/one</link><pubDate>Mon, 21 Dec 2026 10:00:00 GMT</pubDate></item></channel></rss>`;
    expect(parseXmlFeed(xml)).toHaveLength(1);
  });

  it("parses Atom entries using the alternate link",()=>{
    const xml=`<feed xmlns="http://www.w3.org/2005/Atom">
      <entry><title type="html">Deepfake fraud</title><link rel="self" href="https://example.com/self"/><link rel="alternate" href="https://example.com/story"/><published>2026-12-21T09:30:00-05:00</published><summary type="html">&lt;p&gt;Scam&lt;/p&gt;</summary></entry>
    </feed>`;
    expect(parseXmlFeed(xml)).toEqual([{title:"Deepfake fraud",url:"https://example.com/story",publishedAt:"2026-12-21T14:30:00.000Z",summary:"Scam"}]);
  });

  it("returns nothing for malformed or unknown documents",()=>{
    expect(parseXmlFeed("<html><body>nope</body></html>")).toEqual([]);
    expect(parseXmlFeed("")).toEqual([]);
  });
});

describe("parseGdeltArticles",()=>{
  it("normalizes GDELT seendate timestamps",()=>{
    expect(parseGdeltArticles({articles:[{url:"https://news.example/x",title:"AI outage",seendate:"20261222T143000Z",domain:"news.example"},{url:"https://news.example/y",title:"Bad",seendate:"yesterday"}]}))
      .toEqual([{title:"AI outage",url:"https://news.example/x",publishedAt:"2026-12-22T14:30:00.000Z",summary:"Reported by news.example"}]);
  });

  it("returns nothing for an unexpected payload",()=>{
    expect(parseGdeltArticles("rate limited")).toEqual([]);
    expect(parseGdeltArticles({})).toEqual([]);
  });
});

describe("canonicalUrl",()=>{
  it("removes tracking parameters and fragments but keeps meaningful query values",()=>{
    expect(canonicalUrl("https://example.com/a?id=4&utm_source=x&fbclid=y#top")).toBe("https://example.com/a?id=4");
  });
});
