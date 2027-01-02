import {beforeEach,expect,it,vi} from "vitest";
const store=vi.hoisted(()=>({postedById:vi.fn(),requestTakedown:vi.fn(),finishTakedown:vi.fn(),noteTakedown:vi.fn(),cancelTakedown:vi.fn()}));
const meta=vi.hoisted(()=>({canDeleteInstagram:vi.fn(),deleteInstagram:vi.fn()}));
const admin=vi.hoisted(()=>({currentAdmin:vi.fn()}));
vi.mock("server-only",()=>({}));
vi.mock("next/cache",()=>({refresh:vi.fn()}));
vi.mock("@/lib/account/admin",()=>admin);
vi.mock("@/lib/social/store",()=>store);
vi.mock("@/lib/social/meta-delete",()=>meta);
vi.mock("@/lib/social/config",()=>({metaToken:()=>"key"}));
import {deletePosted,keepPosted} from "./takedown-actions";

const ID="00000000-0000-4000-8000-000000000001",URL_="https://www.instagram.com/p/abc/";
const form=(confirm="yes")=>{const f=new FormData();f.set("postedId",ID);f.set("confirm",confirm);return f;};
beforeEach(()=>{
  vi.resetAllMocks();
  admin.currentAdmin.mockResolvedValue({accountId:"owner"});
  store.postedById.mockResolvedValue({id:ID,platform:"instagram",url:URL_,removedAt:null});
  store.requestTakedown.mockResolvedValue("t1");store.finishTakedown.mockResolvedValue(true);
  meta.canDeleteInstagram.mockResolvedValue(true);meta.deleteInstagram.mockResolvedValue({deleted:true});
});

it("deletes an Instagram post at once and marks it removed",async()=>{
  expect(await deletePosted(null,form())).toEqual({ok:true,message:"Deleted from Instagram."});
  expect(meta.deleteInstagram).toHaveBeenCalledExactlyOnceWith({token:"key",url:URL_});
  expect(store.finishTakedown).toHaveBeenCalledExactlyOnceWith("t1");
});
it("leaves a refused delete on the list, still marked live, with the reason",async()=>{
  meta.deleteInstagram.mockResolvedValue({deleted:false,message:"Meta refused."});
  expect((await deletePosted(null,form())).message).toBe("Not deleted yet. Meta refused. The social manager will delete it from Instagram by hand.");
  expect(store.noteTakedown).toHaveBeenCalledExactlyOnceWith("t1","Meta refused.");
  expect(store.finishTakedown).not.toHaveBeenCalled();
});
it("hands other platforms, and a key that can't delete, to the social-media session",async()=>{
  meta.canDeleteInstagram.mockResolvedValue(false);
  expect((await deletePosted(null,form())).message).toContain("by hand");
  meta.canDeleteInstagram.mockResolvedValue(true);
  for(const platform of ["x","facebook","youtube"]){store.postedById.mockResolvedValue({id:ID,platform,url:"https://x.com/a",removedAt:null});expect((await deletePosted(null,form())).ok).toBe(true);}
  expect(meta.deleteInstagram).not.toHaveBeenCalled();
  expect(store.finishTakedown).not.toHaveBeenCalled();
});
it("touches nothing when signed out, not confirmed, already removed or already asked for",async()=>{
  const tries=[async()=>{admin.currentAdmin.mockResolvedValueOnce(null);return deletePosted(null,form());},()=>deletePosted(null,form("")),
    async()=>{store.postedById.mockResolvedValueOnce({id:ID,platform:"instagram",url:URL_,removedAt:"2027-01-01T00:00:00Z"});return deletePosted(null,form());},
    async()=>{store.requestTakedown.mockResolvedValueOnce(null);return deletePosted(null,form());}];
  for(const t of tries)expect((await t()).ok).toBe(false);
  expect(meta.deleteInstagram).not.toHaveBeenCalled();
});
it("lets only the signed-in owner keep a post after all",async()=>{
  store.cancelTakedown.mockResolvedValue(true);
  expect((await keepPosted(null,form())).ok).toBe(true);
  admin.currentAdmin.mockResolvedValue(null);
  expect((await keepPosted(null,form())).ok).toBe(false);
  expect(store.cancelTakedown).toHaveBeenCalledTimes(1);
});
