import {beforeEach,describe,expect,it,vi} from "vitest";
vi.mock("server-only",()=>({}));
const store=vi.hoisted(()=>({approvalOf:vi.fn(),finishPublish:vi.fn(),insertPublication:vi.fn(),openPublishAttempts:vi.fn(),recordAppPost:vi.fn(),setPublishContainer:vi.fn(),startScheduled:vi.fn(),versionsById:vi.fn()}));
const meta=vi.hoisted(()=>({instagramAccount:vi.fn(),publishInstagram:vi.fn(),resolveContainer:vi.fn()}));
vi.mock("./store",()=>store);
vi.mock("./config",()=>({SOCIAL_HOST:"social.test",metaToken:()=>"key"}));
vi.mock("./meta-publish",async(original)=>({...await original<object>(),...meta}));
import {parseContent} from "./content";
import {runAttempt,runDue,settleStuck} from "./publish";
import type {PublishAttempt} from "./store";
import {SHA,still} from "./test-fixtures";

const parsed=parseContent(still);if(!parsed.ok)throw new Error("fixture");
const version={id:"v",postId:"p",number:1,contentHash:parsed.hash,createdAt:"",content:parsed.content,flags:[],note:null};
const NOW=new Date("2027-01-18T18:05:00Z");
const attempt=(change:Partial<PublishAttempt>={}):PublishAttempt=>({id:"a",postId:"p",versionId:"v",contentHash:parsed.hash,platform:"instagram",state:"started",runAt:"2027-01-18T18:00:00Z",containerId:null,detail:null,startedAt:"2027-01-18T18:05:00Z",...change});
const due=attempt({state:"scheduled",startedAt:null});
const LIVE={state:"published",mediaId:"m",url:"https://www.instagram.com/p/a/",postedAt:"2027-01-18T18:05:10.000Z",aiLabel:true};
const bundle=(change:object={})=>({label:"Still",publications:[],media:{[SHA]:{exact:true}},...change});

beforeEach(()=>{
  vi.resetAllMocks();vi.stubEnv("SOCIAL_API_TOKEN","s".repeat(40));
  store.versionsById.mockResolvedValue([version]);store.approvalOf.mockResolvedValue({approved:true,bundle:bundle()});
  store.finishPublish.mockResolvedValue(true);store.startScheduled.mockResolvedValue(attempt());store.openPublishAttempts.mockResolvedValue([due]);
  meta.instagramAccount.mockResolvedValue({ok:true,id:"178",recent:[]});meta.publishInstagram.mockResolvedValue(LIVE);
});

describe("runAttempt",()=>{
  it("posts the accepted content and records it",async()=>{
    expect(await runAttempt(attempt())).toEqual({ok:true,message:"Posted to Instagram.",url:LIVE.url});
    expect(meta.publishInstagram.mock.calls[0][0]).toMatchObject({account:"178",content:parsed.content});
    expect(meta.publishInstagram.mock.calls[0][0].links[0]).toMatch(new RegExp(`^https://social.test/api/social/media/${SHA}\\?expires=\\d+&signature=`));
    expect(store.insertPublication).toHaveBeenCalledExactlyOnceWith({versionId:"v",contentHash:parsed.hash,platform:"instagram",url:LIVE.url});
    expect(store.recordAppPost).toHaveBeenCalledOnce();
  });
  it("posts nothing when it is no longer accepted, already posted, already live, or Instagram can't be read",async()=>{
    const cases:(()=>void)[]=[
      ()=>store.approvalOf.mockResolvedValue({approved:false,bundle:bundle()}),
      ()=>store.approvalOf.mockResolvedValue({approved:true,bundle:bundle({publications:[{platform:"instagram"}]})}),
      ()=>meta.instagramAccount.mockResolvedValue({ok:true,id:"178",recent:[{caption:still.captions.instagram,url:LIVE.url}]}),
      ()=>meta.instagramAccount.mockResolvedValue({ok:false,problem:"no"}),
      ()=>store.versionsById.mockResolvedValue([]),
    ];
    for(const set of cases){
      set();
      expect((await runAttempt(attempt())).ok).toBe(false);
      store.versionsById.mockResolvedValue([version]);store.approvalOf.mockResolvedValue({approved:true,bundle:bundle()});
    }
    expect(meta.publishInstagram).not.toHaveBeenCalled();
    expect(store.finishPublish.mock.calls.map((c)=>c[1])).toEqual(cases.map(()=>"failed"));
  });
  it("keeps the post reserved when the result is unclear, and asks for a look when the AI label is not confirmed",async()=>{
    meta.publishInstagram.mockResolvedValueOnce({state:"unknown",message:"Meta did not answer."});
    expect((await runAttempt(attempt())).message).toMatch(/may have been posted/);
    expect(store.finishPublish).not.toHaveBeenCalled();
    meta.publishInstagram.mockResolvedValueOnce({...LIVE,aiLabel:false});
    expect((await runAttempt(attempt())).message).toMatch(/didn't confirm the AI label/);
  });
});

describe("runDue",()=>{
  it("sends what is due",async()=>{
    expect(await runDue(NOW)).toEqual([{id:"a",ok:true,message:"Posted to Instagram."}]);
  });
  it("leaves alone what was canceled or taken by another run",async()=>{
    store.startScheduled.mockResolvedValue(null);
    expect(await runDue(NOW)).toEqual([]);
    expect(meta.publishInstagram).not.toHaveBeenCalled();
  });
  it("never sends a post more than 3 hours late",async()=>{
    expect((await runDue(new Date("2027-01-18T21:00:01Z")))[0]).toMatchObject({ok:false});
    expect(meta.publishInstagram).not.toHaveBeenCalled();
    expect(store.finishPublish.mock.calls[0][1]).toBe("failed");
  });
  it("goes on to the next post when one stops with an error",async()=>{
    vi.spyOn(console,"error").mockImplementation(()=>{});
    store.openPublishAttempts.mockResolvedValue([due,{...due,id:"b"}]);
    store.startScheduled.mockRejectedValueOnce(new Error("db")).mockResolvedValueOnce(attempt({id:"b"}));
    expect((await runDue(NOW)).map((r)=>r.ok)).toEqual([false,true]);
  });
  it("settles a stuck try by reading, and leaves a running one",async()=>{
    store.openPublishAttempts.mockResolvedValue([attempt()]);
    expect(await runDue(NOW)).toEqual([]);
    meta.resolveContainer.mockResolvedValue(LIVE);
    store.openPublishAttempts.mockResolvedValue([attempt({startedAt:"2027-01-18T17:00:00Z",containerId:"c"})]);
    expect((await runDue(NOW))[0].ok).toBe(true);
    expect((await settleStuck(attempt({startedAt:"2027-01-18T17:00:00Z"}),NOW)).message).toMatch(/stopped before reaching/);
    expect(meta.publishInstagram).not.toHaveBeenCalled();
  });
});
