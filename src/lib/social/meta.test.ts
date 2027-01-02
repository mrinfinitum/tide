import {describe,expect,it,vi} from "vitest";
vi.mock("server-only",()=>({}));
import {META_PAGE_ID,metaOverview,metaTime} from "./meta";

const KEY="system-key",PAGE_KEY="page-key",NOW=new Date("2027-01-02T12:00:00Z");
type Call={url:URL;method:string;auth:string};
function fake(answers:Record<string,unknown>){
  const calls:Call[]=[];
  const fetcher=(async(input:URL,init:RequestInit)=>{
    const url=new URL(input);
    calls.push({url,method:init.method??"GET",auth:new Headers(init.headers).get("authorization")??""});
    const body=answers[url.pathname.replace(/^\/v[\d.]+\//,"")];
    if(body==="timeout")throw new Error(`failed with ${KEY}`);
    return new Response(JSON.stringify(body??{error:{code:100,message:"unknown"}}),{status:body&&!(body as {error?:unknown}).error?200:400});
  }) as unknown as typeof fetch;
  return {calls,fetcher};
}
const GOOD={
  "me/permissions":{data:["instagram_basic","instagram_content_publish","pages_manage_posts","pages_read_engagement"].map((permission)=>({permission,status:"granted"})).concat({permission:"pages_show_list",status:"declined"})},
  [META_PAGE_ID]:{name:"Frontier Drift",access_token:PAGE_KEY,instagram_business_account:{id:"178",username:"frontier.drift",media_count:9,followers_count:3}},
  [`${META_PAGE_ID}/published_posts`]:{data:[{id:"1_2",message:"Hello",created_time:"2027-01-01T18:00:00+0000",permalink_url:"https://www.facebook.com/1/posts/2",full_picture:"https://x.fbcdn.net/p.jpg"}],paging:{next:`https://graph.facebook.com/x?access_token=${PAGE_KEY}`}},
  [`${META_PAGE_ID}/scheduled_posts`]:{data:[{id:"1_3",scheduled_publish_time:1798912800,permalink_url:"javascript:alert(1)"}]},
  "178/media":{data:[{id:"5",caption:"A reel",media_type:"VIDEO",media_product_type:"REELS",permalink:"https://www.instagram.com/reel/abc/",timestamp:"2027-01-01T18:00:00+0000",is_ai_generated:true,media_url:"https://x.cdninstagram.com/v.mp4",thumbnail_url:"https://x.cdninstagram.com/t.jpg"},{id:"6",media_type:"IMAGE",media_url:"https://x.cdninstagram.com/i.jpg"},{id:"7",media_type:"VIDEO",media_url:"https://x.cdninstagram.com/w.mp4"}]},
  "178/content_publishing_limit":{data:[{quota_usage:0,config:{quota_total:100,quota_duration:86400}}]},
};

describe("metaOverview",()=>{
  it("reads both accounts and reports what Meta gave",async()=>{
    const {fetcher}=fake(GOOD);
    const o=await metaOverview(KEY,fetcher,NOW);
    expect(o.page).toEqual({ok:true,data:{name:"Frontier Drift",instagram:{id:"178",username:"frontier.drift",posts:9,followers:3}}});
    expect(o.permissions).toMatchObject({ok:true,data:{missing:["pages_show_list"]}});
    expect(o.facebookPosts).toEqual({ok:true,data:[{id:"1_2",url:"https://www.facebook.com/1/posts/2",text:"Hello",at:"2027-01-01T18:00:00.000Z",kind:null,aiLabel:null,picture:"https://x.fbcdn.net/p.jpg"}]});
    expect(o.facebookScheduled).toEqual({ok:true,data:[{id:"1_3",url:null,text:null,at:"2027-01-02T18:00:00.000Z",kind:null,aiLabel:null,picture:null}]});
    expect(o.instagramPosts).toMatchObject({ok:true,data:[{kind:"Reel",aiLabel:true,picture:"https://x.cdninstagram.com/t.jpg"},{kind:"Post",text:null,at:null,aiLabel:null,picture:"https://x.cdninstagram.com/i.jpg"},{kind:"Video",picture:null}]});
    expect(o.instagramQuota).toEqual({ok:true,data:{used:0,total:100}});
  });
  it("only reads, and keeps both keys out of addresses and results",async()=>{
    const {fetcher,calls}=fake(GOOD);
    const o=await metaOverview(KEY,fetcher,NOW);
    expect(calls).toHaveLength(6);
    for(const c of calls){
      expect(c.method).toBe("GET");
      expect(c.url.origin).toBe("https://graph.facebook.com");
      expect(c.url.href).not.toContain(KEY);
      expect(c.url.href).not.toContain(PAGE_KEY);
      expect(c.auth).toBe(`Bearer ${c.url.pathname.endsWith("_posts")?PAGE_KEY:KEY}`);
    }
    expect(JSON.stringify(o)).not.toMatch(/system-key|page-key/);
  });
  it("explains a bad key without repeating it, and stops there",async()=>{
    const error={error:{code:190,message:`Invalid token ${KEY}`}};
    const {fetcher,calls}=fake({"me/permissions":error,[META_PAGE_ID]:error});
    const o=await metaOverview(KEY,fetcher,NOW);
    expect(calls).toHaveLength(2);
    for(const part of [o.page,o.facebookPosts,o.instagramPosts,o.instagramQuota])expect(part).toMatchObject({ok:false,code:190,problem:"The key is not valid (expired, revoked or copied wrong). Meta says: Invalid token [key]"});
  });
  it("lets one part fail on its own",async()=>{
    const {fetcher}=fake({...GOOD,"178/media":{error:{code:200,message:"Permissions error"}},[`${META_PAGE_ID}/scheduled_posts`]:"timeout"});
    const o=await metaOverview(KEY,fetcher,NOW);
    expect(o.instagramPosts).toMatchObject({ok:false,code:200});
    expect(o.facebookScheduled).toEqual({ok:false,code:null,problem:"Meta did not answer."});
    expect(o.facebookPosts.ok).toBe(true);
  });
});

it("reads Meta's two time formats",()=>{
  expect(metaTime("2027-01-01T18:00:00+0000")).toBe("2027-01-01T18:00:00.000Z");
  expect(metaTime("1798912800")).toBe("2027-01-02T18:00:00.000Z");
  expect(metaTime(1798912800)).toBe("2027-01-02T18:00:00.000Z");
  expect(metaTime("soon")).toBeNull();
  expect(metaTime(undefined)).toBeNull();
});
