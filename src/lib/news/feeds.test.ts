import {describe,expect,it} from "vitest";
import {canonicalUrl,notFromTheFuture,parseGdeltArticles,parseXmlFeed} from "./feeds";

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

describe("feed images",()=>{
  const rss=(item:string)=>`<?xml version="1.0"?><rss xmlns:media="http://search.yahoo.com/mrss/" xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel><item><title>T</title><link>https://example.com/a</link><pubDate>Tue, 22 Dec 2026 10:00:00 GMT</pubDate>${item}</item></channel></rss>`;
  it("prefers the widest media:content image",()=>{
    const [item]=parseXmlFeed(rss(`<media:content url="https://cdn.example.com/small.jpg" medium="image" width="200"/><media:content url="https://cdn.example.com/large.jpg" medium="image" width="1200"/>`));
    expect(item.image).toBe("https://cdn.example.com/large.jpg");
  });
  it("reads media:thumbnail and image enclosures",()=>{
    expect(parseXmlFeed(rss(`<media:thumbnail url="https://cdn.example.com/t.jpg" width="240"/>`))[0].image).toBe("https://cdn.example.com/t.jpg");
    expect(parseXmlFeed(rss(`<enclosure url="https://cdn.example.com/e.png" type="image/png" length="1"/>`))[0].image).toBe("https://cdn.example.com/e.png");
  });
  it("falls back to the first real image in the story HTML, skipping tracking pixels",()=>{
    const [item]=parseXmlFeed(rss(`<content:encoded><![CDATA[<img src="https://media.example.com/tracking/pixel.png" width="1" height="1"/><p>x</p><img src="https://cdn.example.com/photo.webp?w=800&amp;q=80" alt=""/>]]></content:encoded>`));
    expect(item.image).toBe("https://cdn.example.com/photo.webp?w=800&q=80");
  });
  it("keeps no image when there is none, and never keeps plain http images or video media",()=>{
    expect(parseXmlFeed(rss(""))[0].image).toBeUndefined();
    expect(parseXmlFeed(rss(`<media:content url="http://cdn.example.com/a.jpg" medium="image"/>`))[0].image).toBeUndefined();
    expect(parseXmlFeed(rss(`<media:content url="https://cdn.example.com/a.mp4" medium="video"/>`))[0].image).toBeUndefined();
  });
  it("decodes entities in image URLs, skips empty-file placeholders and asks BBC for its larger size",()=>{
    expect(parseXmlFeed(rss(`<content:encoded><![CDATA[<img src="https://cdn.example.com/a.jpg?quality=90&#038;w=800"/>]]></content:encoded>`))[0].image).toBe("https://cdn.example.com/a.jpg?quality=90&w=800");
    expect(parseXmlFeed(rss(`<enclosure url="https://res.cloudinary.com/x/image/upload/d_fallback.jpg,w_800/v1/legacy/d41d8cd98f00b204e9800998ecf8427e" type="image/jpeg"/>`))[0].image).toBeUndefined();
    expect(parseXmlFeed(rss(`<media:thumbnail width="240" url="https://ichef.bbci.co.uk/ace/standard/240/cpsprodpb/x/live/y.jpg"/>`))[0].image).toBe("https://ichef.bbci.co.uk/ace/standard/976/cpsprodpb/x/live/y.jpg");
    expect(parseXmlFeed(rss(`<media:content medium="image" url="https://www.pymnts.com/wp-content/uploads/2026/12/a.jpeg?w=457"/>`))[0].image).toBe("https://www.pymnts.com/wp-content/uploads/2026/12/a.jpeg");
    expect(parseXmlFeed(rss(`<media:content medium="image" url="https://i0.wp.com/cdn.dtmg.xyz/uploads/2026/12/b.jpg?resize=440%2C292&amp;ssl=1"/>`))[0].image).toBe("https://i0.wp.com/cdn.dtmg.xyz/uploads/2026/12/b.jpg?ssl=1");
  });
  it("reads GDELT social images",()=>{
    const [item]=parseGdeltArticles({articles:[{url:"https://example.com/a",title:"T",seendate:"20261222T143000Z",socialimage:"https://example.com/i.jpg"}]});
    expect(item.image).toBe("https://example.com/i.jpg");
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

describe("decodeFeed",()=>{
  it("decodes a Latin-1 feed by its XML declaration and UTF-8 otherwise",async()=>{
    const {decodeFeed}=await import("./feeds");
    const latin=new Uint8Array([...new TextEncoder().encode('<?xml version="1.0" encoding="ISO-8859-1"?><t>caf'),0xe9,...new TextEncoder().encode("</t>")]).buffer;
    expect(decodeFeed(latin,"text/xml")).toContain("café");
    expect(decodeFeed(new TextEncoder().encode("<t>café</t>").buffer as ArrayBuffer,"application/rss+xml; charset=utf-8")).toContain("café");
  });
});

describe("notFromTheFuture",()=>{
  const fetchedAt="2026-12-28T12:00:00.000Z";
  it("keeps stories dated before the fetch or within the tolerance",()=>{
    expect(notFromTheFuture("2026-12-28T11:00:00.000Z",fetchedAt)).toBe(true);
    expect(notFromTheFuture("2026-12-28T17:00:00.000Z",fetchedAt)).toBe(true);
  });
  it("drops stories dated well after the fetch, and unreadable dates",()=>{
    expect(notFromTheFuture("2027-02-09T14:00:00.000Z",fetchedAt)).toBe(false);
    expect(notFromTheFuture("not a date",fetchedAt)).toBe(false);
  });
});
