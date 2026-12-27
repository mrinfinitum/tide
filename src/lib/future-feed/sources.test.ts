import {describe,expect,it} from "vitest";
import {feedAge,mixSources} from "./format";
import {displayableFeedImage} from "./image-hosts";
import {acceptFeedItems,CURATED_FEED_ITEMS,FEED_QUERIES,instagramEmbedUrl,parseCommons,parseInstagram,parseMastodon,parseNasa,passesBlocklist,stripHtml,type FeedItemWrite,type FeedQuery} from "./sources";

const AT="2026-12-25T12:00:00.000Z";
const q=(source:FeedQuery["source"]):FeedQuery=>FEED_QUERIES.find((query)=>query.source===source) as FeedQuery;

const account={acct:"maker@example.social",url:"https://example.social/@maker",discoverable:true,indexable:true,noindex:false,bot:false};
const status=(over:Record<string,unknown>={},acc:Record<string,unknown>={})=>({
  id:"1",url:"https://example.social/@maker/1",created_at:"2026-12-24T10:00:00.000Z",visibility:"public",sensitive:false,spoiler_text:"",in_reply_to_id:null,
  content:"<p>A green city &amp; its trams</p><p>#solarpunk</p>",account:{...account,...acc},
  media_attachments:[{type:"image",preview_url:"https://files.mastodon.social/cache/media_attachments/files/1/small/a.png",description:"Towers covered in gardens",meta:{small:{width:640,height:480}}}],
  ...over,
});

describe("stripHtml",()=>{
  it("drops tags, keeps paragraph breaks and decodes entities",()=>{
    expect(stripHtml("<p>A &amp; B</p><p>C&#39;s <a href=\"x\">link</a></p>")).toBe("A & B\n\nC's link");
  });
});

describe("parseMastodon",()=>{
  it("keeps a public, opted-in post with an image from the instance's media server",()=>{
    const [item]=parseMastodon([status()],q("mastodon"),AT);
    expect(item).toMatchObject({source:"mastodon",sourceId:"1",title:"A green city & its trams",author:"@maker@example.social",imageAlt:"Towers covered in gardens",imageWidth:640,license:null,retrievedAt:AT});
  });
  it("skips people who have not opted in to discovery or search, and bots",()=>{
    expect(parseMastodon([status({},{discoverable:false})],q("mastodon"),AT)).toHaveLength(0);
    expect(parseMastodon([status({},{indexable:false})],q("mastodon"),AT)).toHaveLength(0);
    expect(parseMastodon([status({},{noindex:true})],q("mastodon"),AT)).toHaveLength(0);
    expect(parseMastodon([status({},{bot:true})],q("mastodon"),AT)).toHaveLength(0);
  });
  it("skips replies, sensitive posts, content warnings, non-public posts, images from other servers and images without alt text",()=>{
    for(const over of [{in_reply_to_id:"9"},{sensitive:true},{spoiler_text:"CW"},{visibility:"unlisted"},{media_attachments:[{type:"image",preview_url:"https://cdn.example/a.png",description:"A long enough description"}]},{media_attachments:[{type:"image",preview_url:"https://files.mastodon.social/cache/media_attachments/a.png"}]},{media_attachments:[]}]){
      expect(parseMastodon([status(over)],q("mastodon"),AT)).toHaveLength(0);
    }
  });
});

describe("parseCommons",()=>{
  const page=(license:string,mime="image/jpeg")=>({query:{pages:{"7":{pageid:7,title:"File:Solar_city.jpg",imageinfo:[{timestamp:"2026-12-01T00:00:00Z",mime,thumburl:"https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/Solar_city.jpg/800px-Solar_city.jpg?utm_source=x",thumbwidth:800,thumbheight:450,descriptionurl:"https://commons.wikimedia.org/wiki/File:Solar_city.jpg",extmetadata:{LicenseShortName:{value:license},Artist:{value:"<a href=\"//commons.wikimedia.org/wiki/User:A\">A</a>"}}}]}}}});
  it("keeps freely licensed images, credits the artist and drops tracking parameters",()=>{
    const [item]=parseCommons(page("CC BY-SA 4.0"),q("commons"),AT);
    expect(item).toMatchObject({title:"Solar city",author:"A",license:"CC BY-SA 4.0",imageUrl:"https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/Solar_city.jpg/800px-Solar_city.jpg"});
    expect(parseCommons(page("Public domain"),q("commons"),AT)).toHaveLength(1);
  });
  it("skips non-free licenses and non-photo formats",()=>{
    expect(parseCommons(page("Fair use"),q("commons"),AT)).toHaveLength(0);
    expect(parseCommons(page("CC BY-SA 4.0","image/svg+xml"),q("commons"),AT)).toHaveLength(0);
  });
});

describe("parseNasa",()=>{
  it("skips press photos that are not concepts or illustrations",()=>{
    const json={collection:{items:[{data:[{nasa_id:"P2",title:"Agency leaders sign agreement",media_type:"image",date_created:"2026-05-01T00:00:00Z"}],links:[{href:"https://images-assets.nasa.gov/image/P2/P2~medium.jpg"}]}]}};
    expect(parseNasa(json,q("nasa"),AT)).toHaveLength(0);
  });
  it("uses the medium image and credits the creator",()=>{
    const json={collection:{items:[{data:[{nasa_id:"PIA1",title:"Habitat (Artist's Concept)",media_type:"image",date_created:"2026-05-01T00:00:00Z",description:"A base.",secondary_creator:"NASA/JPL"}],links:[{href:"https://images-assets.nasa.gov/image/PIA1/PIA1~thumb.jpg",rel:"preview"},{href:"https://images-assets.nasa.gov/image/PIA1/PIA1~medium.jpg",width:1280,height:720}]}]}};
    const [item]=parseNasa(json,q("nasa"),AT);
    expect(item).toMatchObject({url:"https://images.nasa.gov/details/PIA1",author:"NASA/JPL",imageUrl:"https://images-assets.nasa.gov/image/PIA1/PIA1~medium.jpg",imageWidth:1280,license:"NASA media guidelines"});
  });
});

describe("parseInstagram",()=>{
  it("keeps image posts with a post link and no copied image",()=>{
    const json={data:[{id:"5",media_type:"IMAGE",permalink:"https://www.instagram.com/p/AbC_1/",timestamp:"2026-12-24T09:00:00+0000",caption:"Cities of 2045\n#futurecity"},{id:"6",media_type:"VIDEO",permalink:"https://www.instagram.com/reel/X/",timestamp:"2026-12-24T09:00:00+0000"}]};
    const items=parseInstagram(json,q("instagram"),AT);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({title:"Cities of 2045",imageUrl:null,publishedAt:"2026-12-24T09:00:00.000Z"});
    expect(instagramEmbedUrl(items[0].url)).toBe("https://www.instagram.com/p/AbC_1/embed/");
    expect(instagramEmbedUrl("https://evil.example/p/x/")).toBeNull();
  });
});

describe("acceptFeedItems",()=>{
  const base=parseMastodon([status()],q("mastodon"),AT)[0] as FeedItemWrite;
  it("drops duplicates, blocked words and items without an image",()=>{
    expect(acceptFeedItems([base,{...base}])).toHaveLength(1);
    expect(acceptFeedItems([{...base,sourceId:"2",text:"Huge crypto AIRDROP today"}])).toHaveLength(0);
    expect(acceptFeedItems([{...base,sourceId:"3",imageUrl:null}])).toHaveLength(0);
    expect(passesBlocklist("Solar farms","Kelp forests")).toBe(true);
    expect(passesBlocklist("Casino towers")).toBe(false);
  });
});

describe("displayableFeedImage",()=>{
  it("allows the listed image servers only, without queries",()=>{
    expect(displayableFeedImage("https://images-assets.nasa.gov/image/PIA1/PIA1~medium.jpg")).not.toBeNull();
    expect(displayableFeedImage("https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/x.jpg/800px-x.jpg")).not.toBeNull();
    expect(displayableFeedImage("https://thumb.wikimedia.org/wikipedia/commons/thumb/a/x.jpg?utm=1")).toBeNull();
    expect(displayableFeedImage("https://scontent.cdninstagram.com/v/a.jpg")).toBeNull();
    expect(displayableFeedImage("http://files.mastodon.social/a.png")).toBeNull();
  });
});

describe("feedAge",()=>{
  it("reads as a short age",()=>{
    const now=Date.parse(AT);
    expect(feedAge("2026-12-25T11:59:30.000Z",now)).toBe("just now");
    expect(feedAge("2026-12-25T11:30:00.000Z",now)).toBe("30 min ago");
    expect(feedAge("2026-12-24T12:00:00.000Z",now)).toBe("24 h ago");
    expect(feedAge("2026-12-15T12:00:00.000Z",now)).toBe("10 days ago");
  });
});

describe("mixSources",()=>{
  it("takes items in turn from each source",()=>{
    const items=[{source:"m",id:1},{source:"m",id:2},{source:"m",id:3},{source:"c",id:4},{source:"n",id:5}];
    expect(mixSources(items,4).map((item)=>item.id)).toEqual([1,4,5,2]);
  });
});

describe("CURATED_FEED_ITEMS",()=>{
  it("are credited, embeddable, within the stored limits and accepted by the feed's own filter",()=>{
    expect(acceptFeedItems(CURATED_FEED_ITEMS)).toHaveLength(CURATED_FEED_ITEMS.length);
    for(const item of CURATED_FEED_ITEMS){
      expect(item.author,item.url).toBeTruthy();
      expect(item.authorUrl?.startsWith("https://")).toBe(true);
      expect(item.title.length).toBeLessThanOrEqual(200);
      expect((item.text??"").length).toBeLessThanOrEqual(400);
      expect(Date.parse(item.publishedAt)).toBeLessThanOrEqual(Date.parse(item.retrievedAt));
      expect(Date.parse(item.retrievedAt)).toBeLessThanOrEqual(Date.now());
      if(item.source==="instagram")expect(instagramEmbedUrl(item.url)).not.toBeNull();
    }
  });
});
