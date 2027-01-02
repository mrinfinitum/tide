import {beforeEach,describe,expect,it,vi} from "vitest";
vi.mock("server-only",()=>({}));
const store=vi.hoisted(()=>({markChecked:vi.fn(),markMissing:vi.fn(),saveXPosts:vi.fn(),storedXPosts:vi.fn()}));
vi.mock("./x-store",()=>store);
vi.mock("./x-connection",()=>({xAccess:async()=>({ok:true,token:"t",userId:"42"})}));
import {findOnX,ownText,readPage,syncX} from "./x-live";

const post=(id:string,text="Words https://t.co/abc",at="2027-01-02T18:00:00.000Z")=>({id,text,created_at:at,attachments:{media_keys:[`3_${id}`]}});
const body=(ids:string[],next?:string)=>({data:ids.map((i)=>post(i)),includes:{media:ids.map((i)=>({media_key:`3_${i}`,type:"photo",url:`https://pbs.twimg.com/media/${i}.jpg`}))},meta:next?{next_token:next}:{}});
const fake=(...pages:object[])=>{const urls:URL[]=[];return {urls,fetcher:(async(u:URL)=>{urls.push(u);return new Response(JSON.stringify(pages[urls.length-1]??{}),{status:200});}) as unknown as typeof fetch};};
const stored=(id:string,change:object={})=>({id,text:"Words",postedAt:"2027-01-01T18:00:00.000Z",media:[],missingAt:null,...change});
beforeEach(()=>{vi.resetAllMocks();store.storedXPosts.mockResolvedValue([]);store.markMissing.mockResolvedValue(0);});

describe("reading X",()=>{
  it("keeps a post's own words, its whole long text, and only pictures from X's server",()=>{
    expect(ownText("A &amp; B &lt;3 https://t.co/a https://t.co/b",true)).toBe("A & B <3");
    expect(ownText("See https://t.co/a",false)).toBe("See https://t.co/a");
    const page=readPage({data:[{...post("1"),note_post:{text:"The whole text https://t.co/a"}},{id:"2"}],includes:{media:[{media_key:"3_1",type:"video",preview_image_url:"https://evil.example/a.jpg"}]}});
    expect(page).toEqual([{id:"1",text:"The whole text",postedAt:"2027-01-02T18:00:00.000Z",media:[{key:"3_1",type:"video",picture:null}]}]);
  });
  it("asks X only for posts newer than the newest stored one",async()=>{
    store.storedXPosts.mockResolvedValue([stored("9")]);
    const x=fake(body(["10"]));
    expect(await syncX({fetcher:x.fetcher})).toEqual({ok:true,added:1,gone:0});
    expect(x.urls[0].pathname).toBe("/2/users/42/tweets");
    expect(x.urls[0].searchParams.get("since_id")).toBe("9");
    expect(store.markMissing).not.toHaveBeenCalled();
  });
  it("marks deleted posts only after a full check, over every page",async()=>{
    store.storedXPosts.mockResolvedValue([stored("9"),stored("8")]);store.markMissing.mockResolvedValue(1);
    const x=fake(body(["9"],"more"),body(["7"]));
    expect(await syncX({full:true,fetcher:x.fetcher})).toEqual({ok:true,added:1,gone:1});
    expect(x.urls.map((u)=>[u.searchParams.get("since_id"),u.searchParams.get("pagination_token")])).toEqual([[null,null],[null,"more"]]);
    expect(store.markMissing.mock.calls[0][0]).toEqual(["9","7"]);
  });
  it("marks nothing as deleted when X returns nothing or fails",async()=>{
    await syncX({full:true,fetcher:fake({}).fetcher});
    expect((await syncX({full:true,fetcher:(async()=>new Response("{}",{status:503})) as unknown as typeof fetch})).ok).toBe(false);
    expect(store.markMissing).not.toHaveBeenCalled();
  });
  it("finds a live post by its words, not a deleted or older one",async()=>{
    store.storedXPosts.mockResolvedValue([stored("9",{text:"Same  words"}),stored("8",{text:"Gone",missingAt:"2027-01-02T00:00:00Z"})]);
    const {fetcher}=fake({},{},{});
    expect(await findOnX("Same words",{fetcher})).toMatchObject({ok:true,post:{id:"9"}});
    expect(await findOnX("Same words",{fetcher,since:new Date("2027-01-02T00:00:00Z")})).toEqual({ok:true,post:null});
    expect(await findOnX("Gone",{fetcher})).toEqual({ok:true,post:null});
  });
});
