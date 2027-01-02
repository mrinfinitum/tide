import {describe,expect,it} from "vitest";
import {NEWS_IMAGE_WIDTHS,allowedNewsImage,displayableNewsImage,newsImageAt,newsImageSrcSet,newsImageWidth} from "./image-hosts";

describe("displayableNewsImage",()=>{
  it("allows listed publisher image paths, with or without a query",()=>{
    expect(displayableNewsImage("https://i.guim.co.uk/img/media/abc/master/1.jpg?width=700")).not.toBeNull();
    expect(displayableNewsImage("https://storage.googleapis.com/gweb-uniblog-publish-prod/images/a.jpg")).not.toBeNull();
  });
  it("allows the article-page pictures from TechCrunch uploads and OpenAI's own image space only",()=>{
    expect(displayableNewsImage("https://techcrunch.com/wp-content/uploads/2023/09/crypto-hack-mixin.jpg?resize=1200,800")).not.toBeNull();
    expect(displayableNewsImage("https://images.ctfassets.net/kftzwdyauwt9/abc/def/hero.png?w=1600&h=900&fit=fill")).not.toBeNull();
    expect(displayableNewsImage("https://techcrunch.com/2026/12/26/story/")).toBeNull();
    expect(displayableNewsImage("https://images.ctfassets.net/another-space/abc/hero.png")).toBeNull();
  });
  it("allows the publishers added on 2026-12-27, at the paths their feeds and pages use",()=>{
    for(const url of [
      "https://i.insider.com/6b312f7a616bd8d572a465e2?width=1200",
      "https://helios-i.mashable.com/imagery/articles/abc/hero-image.fill.size_1200x675.jpg",
      "https://img.etimg.com/photo/msid-1/ai.jpg",
      "https://www.livemint.com/lm-img/img/2026/12/23/1600x900/logo/AI_1.jpg",
      "https://cdn.i-scmp.com/sites/default/files/styles/1200x800/public/d8/images/a.jpg",
      "https://cdn.mos.cms.futurecdn.net/gEJdx2NFWboiG3Ct7HbrbN-1920-80.jpg",
      "https://image.cnbcfm.com/api/v1/image/108577295-1798124049217-a.jpeg?v=1&w=1920&h=1080",
      "https://cdn.benzinga.com/files/images/story/2026/12/27/a.jpeg",
      "https://cdn.decrypt.co/wp-content/uploads/2026/12/a.png",
      "https://cdn.sanity.io/images/6oftkxoa/production/abc-1200x675.png",
    ])expect(displayableNewsImage(url),url).not.toBeNull();
    expect(displayableNewsImage("https://cdn.sanity.io/images/someoneelse/production/a.png")).toBeNull();
    expect(displayableNewsImage("https://www.livemint.com/news/a.html")).toBeNull();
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

describe("the first-party image route",()=>{
  it("points pages at this site's own route, with the publisher URL encoded",()=>{
    const src="https://i.guim.co.uk/img/media/abc/master/1.jpg?width=700&s=x";
    expect(displayableNewsImage(src)).toBe(`/api/news-image?src=${encodeURIComponent(src)}`);
    expect(allowedNewsImage(src)).toBe(src);
  });
  it("allows the security publishers added on 2026-12-28, at their paths only",()=>{
    for(const url of [
      "https://blogger.googleusercontent.com/img/b/R29vZ2xl/abc/s1600/ai.jpg",
      "https://eu-images.contentstack.com/v3/assets/blt1/blt2/a.jpg",
      "https://www.bleepstatic.com/content/hl-images/2026/12/28/japan.jpg",
      "https://cms.therecord.media/uploads/U_of_Arizona_5e12a8de27.jpg",
      "https://static01.nyt.com/images/2026/12/28/multimedia/a.jpg",
      "https://static.politico.com/97/12/42d25ab244728cca20b79195ebe5/a.jpg",
    ])expect(allowedNewsImage(url),url).not.toBeNull();
    expect(allowedNewsImage("https://blogger.googleusercontent.com/other/a.jpg")).toBeNull();
    expect(allowedNewsImage("https://user:pw@i.guim.co.uk/img/a.jpg")).toBeNull();
  });
});

describe("policy, jobs and arts feed photos",()=>{
  it("allows each new publisher's own image paths and nothing beside them",()=>{
    for(const url of [
      "https://cdn.nextgov.com/media/img/cd/2026/12/28/GettyImages_2312016328-2/large.jpg",
      "https://fedscoop.com/wp-content/uploads/sites/5/2026/12/shatswell.jpg?w=750",
      "https://www.eff.org/files/banner_library/2027-year-review-banners-meetingthemoment1_ai.jpg",
      "https://imgproxy.divecdn.com/Pf6RBYqGvXKZuAWvT--V-FZPErmFNZCPMtTVgix7IFA/g:ce/rs:fill:1600:900:1/Z3M",
      "https://www.hollywoodreporter.com/wp-content/uploads/2026/12/gettyimages-2242489480-612x612-1.jpg?w=612",
      "https://deadline.com/wp-content/uploads/2026/12/a.jpg",
      "https://cdn.sanity.io/images/cxgd3urn/production/a3776d2db9d180f7907c490cb9f997bc83d0a4e3-3307x2269.jpg",
      "https://www.musicbusinessworldwide.com/files/2026/12/shutterstock_2608484443-e1797432038541.jpg",
      "https://www.publishersweekly.com/images/data/ARTICLE_PHOTO/photo/000/133/133576-1.JPG",
    ])expect(allowedNewsImage(url),url).not.toBeNull();
    expect(allowedNewsImage("https://cdn.sanity.io/images/otherproject/production/a.jpg")).toBeNull();
    expect(allowedNewsImage("https://www.eff.org/sites/all/a.jpg")).toBeNull();
  });
});

describe("news image widths",()=>{
  it("accepts only the listed widths",()=>{
    expect(newsImageWidth("640")).toBe(640);
    expect(newsImageWidth("641")).toBeNull();
    expect(newsImageWidth("99999")).toBeNull();
    expect(newsImageWidth(null)).toBeNull();
    expect(newsImageWidth("abc")).toBeNull();
  });

  it("lists every width in the srcset, on the route's own address",()=>{
    const display="/api/news-image?src=https%3A%2F%2Fexample.com%2Fa.jpg";
    const set=newsImageSrcSet(display).split(", ");
    expect(set).toHaveLength(NEWS_IMAGE_WIDTHS.length);
    expect(set[0]).toBe(`${display}&w=${NEWS_IMAGE_WIDTHS[0]} ${NEWS_IMAGE_WIDTHS[0]}w`);
    expect(newsImageAt(display,480)).toBe(`${display}&w=480`);
  });
});
