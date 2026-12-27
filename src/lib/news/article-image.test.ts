import {describe,expect,it} from "vitest";
import {articleImageFromHtml,readableArticleUrl,storySpecificImage} from "./article-image";

const page=(head:string)=>`<!doctype html><html><head>${head}</head><body><meta property="og:image" content="https://body.example.org/not-this.jpg"></body></html>`;

describe("readableArticleUrl",()=>{
  it("accepts public article pages",()=>{
    expect(readableArticleUrl("https://techcrunch.com/2026/12/26/story/")?.hostname).toBe("techcrunch.com");
    expect(readableArticleUrl("http://www.npr.org/2026/12/26/story")).not.toBeNull();
  });
  it("refuses aggregators, IP literals, internal names, odd ports and credentials",()=>{
    for(const url of ["https://news.google.com/rss/articles/CBMi","https://news.ycombinator.com/item?id=1","https://127.0.0.1/a","https://[::1]/a","https://localhost/a","https://intranet/a","https://printer.local/a","https://site.internal/a","https://techcrunch.com:8443/a","https://user:pw@techcrunch.com/a","ftp://techcrunch.com/a","not a url"])
      expect(readableArticleUrl(url),url).toBeNull();
  });
});

describe("articleImageFromHtml",()=>{
  it("takes og:image from the head, decoding entities",()=>{
    expect(articleImageFromHtml(page(`<meta property="og:image" content="https://techcrunch.com/wp-content/uploads/2023/09/a.jpg?resize=1200,800&amp;q=1" />`),"https://techcrunch.com/x/"))
      .toBe("https://techcrunch.com/wp-content/uploads/2023/09/a.jpg?resize=1200,800&q=1");
  });
  it("prefers og:image:secure_url, accepts content before property, and single quotes",()=>{
    expect(articleImageFromHtml(page(`<meta content='https://cdn.example.org/a.jpg' property='og:image'><meta property="og:image:secure_url" content="https://cdn.example.org/b.jpg">`),"https://example.org/"))
      .toBe("https://cdn.example.org/b.jpg");
    expect(articleImageFromHtml(page(`<meta content='https://cdn.example.org/a.jpg' property='og:image'>`),"https://example.org/")).toBe("https://cdn.example.org/a.jpg");
  });
  it("falls back to twitter:image and resolves relative URLs against the page",()=>{
    expect(articleImageFromHtml(page(`<meta name="twitter:image" content="/media/lead.jpg">`),"https://www.npr.org/2026/12/26/story")).toBe("https://www.npr.org/media/lead.jpg");
  });
  it("refuses http images, logos, placeholders, tracking pixels and images narrower than 400px",()=>{
    const no=(head:string)=>expect(articleImageFromHtml(page(head),"https://example.org/"),head).toBeNull();
    no(`<meta property="og:image" content="http://cdn.example.org/a.jpg">`);
    no(`<meta property="og:image" content="https://cdn.example.org/brand/logo.png">`);
    no(`<meta property="og:image" content="https://cdn.example.org/img/site-logo.png">`);
    no(`<meta property="og:image" content="https://cdn.example.org/placeholder.jpg">`);
    no(`<meta property="og:image" content="https://cdn.example.org/pixel.gif">`);
    no(`<meta property="og:image" content="https://cdn.example.org/a.jpg"><meta property="og:image:width" content="200">`);
    no(``);
  });
  it("ignores meta tags after the head",()=>{
    expect(articleImageFromHtml(`<html><head><title>x</title></head><body><meta property="og:image" content="https://cdn.example.org/a.jpg"></body></html>`,"https://example.org/")).toBeNull();
  });
});

describe("storySpecificImage",()=>{
  it("drops the site's own front-page share image, ignoring resize queries",()=>{
    expect(storySpecificImage("https://images.ctfassets.net/s/banner.png?w=1600","https://images.ctfassets.net/s/banner.png?w=1200")).toBeNull();
  });
  it("keeps a story's own picture",()=>{
    expect(storySpecificImage("https://cdn.example.org/story.jpg","https://cdn.example.org/banner.jpg")).toBe("https://cdn.example.org/story.jpg");
    expect(storySpecificImage("https://cdn.example.org/story.jpg",null)).toBe("https://cdn.example.org/story.jpg");
    expect(storySpecificImage(null,null)).toBeNull();
  });
});
