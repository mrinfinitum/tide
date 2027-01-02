import {beforeEach,expect,it,vi} from "vitest";
const store=vi.hoisted(()=>({insertDecision:vi.fn(),loadPosts:vi.fn(),versionsById:vi.fn(),addOwnerVersionAccepted:vi.fn()}));
const admin=vi.hoisted(()=>({currentAdmin:vi.fn()}));
vi.mock("server-only",()=>({}));
vi.mock("next/cache",()=>({refresh:vi.fn()}));
vi.mock("@/lib/account/admin",()=>admin);
vi.mock("@/lib/social/store",()=>store);
vi.mock("@/lib/social/config",()=>({socialHref:async(path:string)=>path}));
import {acceptWithEdits,dropVersion,rejectVersion} from "./actions";

const edit=vi.hoisted(()=>({applyCopyEdits:vi.fn()}));
vi.mock("@/lib/social/owner-edit",()=>({applyCopyEdits:edit.applyCopyEdits,copyEditsFromForm:()=>({}),ownerEditNote:()=>"Your edit"}));
vi.mock("@/lib/social/rules",()=>({checkContent:()=>[]}));

const POST="00000000-0000-4000-8000-000000000001",VERSION="00000000-0000-4000-8000-000000000002",HASH="a".repeat(64);
const version={id:VERSION,postId:POST,number:2,contentHash:HASH,createdAt:"2027-01-02T12:00:00Z"};
const form=(changeRequest?:string)=>{const f=new FormData();f.set("versionId",VERSION);f.set("contentHash",HASH);if(changeRequest!==undefined)f.set("changeRequest",changeRequest);return f;};
beforeEach(()=>{
  vi.clearAllMocks();
  admin.currentAdmin.mockResolvedValue({accountId:"owner"});
  store.versionsById.mockResolvedValue([version]);store.loadPosts.mockResolvedValue([{versions:[version],withdrawals:[]}]);
});

it("goes back to the queue once a post is sent back or rejected completely",async()=>{
  expect(await rejectVersion(null,form("Brighter sky"))).toMatchObject({ok:true,goTo:`/?returned=${POST}`});
  expect(store.insertDecision).toHaveBeenLastCalledWith(expect.objectContaining({decision:"reject",changeRequest:"Brighter sky"}));
  expect(await dropVersion(null,form())).toMatchObject({ok:true,goTo:`/?dropped=${POST}`});
  expect(store.insertDecision).toHaveBeenLastCalledWith(expect.objectContaining({decision:"drop",changeRequest:null}));
});
it("stays on the post when nothing was recorded",async()=>{
  const blank=await rejectVersion(null,form("  "));
  store.loadPosts.mockResolvedValue([{versions:[version,{...version,id:"00000000-0000-4000-8000-000000000003",number:3}],withdrawals:[]}]);
  const old=await rejectVersion(null,form("Late"));
  admin.currentAdmin.mockResolvedValue(null);
  const signedOut=await dropVersion(null,form());
  for(const r of [blank,old,signedOut]){expect(r.ok).toBe(false);expect(r.goTo).toBeUndefined();}
  expect(store.insertDecision).not.toHaveBeenCalled();
});

const rejected=(decision:"reject"|"drop")=>({versionId:VERSION,contentHash:HASH,decision,changeRequest:"Brighter sky",decidedAt:"2027-01-02T13:00:00Z",decidedBy:"owner"});
it("accepts a version that was rejected and not changed only when the owner confirms",async()=>{
  edit.applyCopyEdits.mockReturnValue({ok:true,hash:HASH,changed:[],content:{}});
  for(const decision of ["reject","drop"] as const){
    store.insertDecision.mockClear();
    store.loadPosts.mockResolvedValue([{versions:[version],withdrawals:[],decisions:[rejected(decision)]}]);
    const stale=await acceptWithEdits(null,form());
    expect(stale).toMatchObject({ok:false,message:expect.stringContaining("hasn't changed since")});
    expect(store.insertDecision).not.toHaveBeenCalled();
    const sure=form();sure.set("acceptAnyway","yes");
    expect(await acceptWithEdits(null,sure)).toMatchObject({ok:true,goTo:`/?accepted=${POST}`});
    expect(store.insertDecision).toHaveBeenCalledWith(expect.objectContaining({decision:"accept"}));
  }
});
it("needs no confirmation for a fresh version, or for one the owner edited",async()=>{
  edit.applyCopyEdits.mockReturnValue({ok:true,hash:HASH,changed:[],content:{}});
  store.loadPosts.mockResolvedValue([{versions:[version],withdrawals:[],decisions:[{...rejected("reject"),versionId:"00000000-0000-4000-8000-000000000009"}]}]);
  expect((await acceptWithEdits(null,form())).ok).toBe(true);
  edit.applyCopyEdits.mockReturnValue({ok:true,hash:"b".repeat(64),changed:["Instagram caption"],content:{}});
  store.loadPosts.mockResolvedValue([{versions:[version],withdrawals:[],decisions:[rejected("reject")]}]);
  store.addOwnerVersionAccepted.mockResolvedValue({number:3});
  expect(await acceptWithEdits(null,form())).toMatchObject({ok:true,message:expect.stringContaining("Accepted v3")});
});
