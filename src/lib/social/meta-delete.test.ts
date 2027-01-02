import {expect,it,vi} from "vitest";
vi.mock("server-only",()=>({}));
import {META_PAGE_ID} from "./meta";
import {canDeleteInstagram,deleteInstagram,instagramCode} from "./meta-delete";

const KEY="system-key",URL_="https://www.instagram.com/p/Abc_1-x/";
type Answer=object|"timeout"|(()=>object|"timeout");
function meta(answers:Record<string,Answer>){
  const calls:string[]=[];
  const fetcher=(async(input:URL,init:RequestInit)=>{
    const url=new URL(input),after=url.searchParams.get("after"),key=`${init.method} ${url.pathname.replace(/^\/v[\d.]+\//,"")}${after?` ${after}`:""}`;
    calls.push(key);
    expect(url.href).not.toContain(KEY);
    const raw=answers[key],body=typeof raw==="function"?raw():raw;
    if(body==="timeout")throw new Error("timeout");
    return new Response(JSON.stringify(body??{error:{code:100,message:`unexpected ${key}`}}),{status:body&&!("error" in body)?200:400});
  }) as unknown as typeof fetch;
  return {calls,fetcher,deletes:()=>calls.filter((c)=>c.startsWith("DELETE"))};
}
const page={[`GET ${META_PAGE_ID}`]:{instagram_business_account:{id:"178"}}};
const other={id:"m0",permalink:"https://www.instagram.com/p/other/"},mine={id:"m1",permalink:URL_};
const run=(fake:ReturnType<typeof meta>,url=URL_)=>deleteInstagram({token:KEY,url,fetcher:fake.fetcher});

it("reads the code from every kind of Instagram link, and nothing else",()=>{
  for(const u of [URL_,"https://instagram.com/reel/Abc_1-x","https://www.instagram.com/frontier.drift/p/Abc_1-x/?img_index=1"])expect(instagramCode(u)).toBe("Abc_1-x");
  for(const u of [null,"https://x.com/p/Abc/","https://www.instagram.com/frontier.drift/","https://www.instagram.com.evil.com/p/Abc/","https://www.instagram.com/stories/frontier.drift/123/"])expect(instagramCode(u)).toBeNull();
});
it("deletes the one post with that link, even on a later page of the list",async()=>{
  const fake=meta({...page,"GET 178/media":{data:[other],paging:{next:"https://x",cursors:{after:"A2"}}},"GET 178/media A2":{data:[mine]},"DELETE m1":{success:true,deleted_id:"m1"}});
  expect(await run(fake)).toEqual({deleted:true});
  expect(fake.deletes()).toEqual(["DELETE m1"]);
});
it("deletes nothing when the post isn't listed, the link is unreadable or Meta can't be read",async()=>{
  const gone=meta({...page,"GET 178/media":{data:[other]}});
  expect(await run(gone)).toMatchObject({deleted:false,message:expect.stringContaining("doesn't list")});
  const bad=meta({});
  expect((await run(bad,"https://www.instagram.com/stories/a/1/")).deleted).toBe(false);
  const down=meta({...page,"GET 178/media":"timeout"});
  expect((await run(down)).deleted).toBe(false);
  for(const f of [gone,bad,down])expect(f.deletes()).toEqual([]);
});
it("says it is still up when Meta refuses, without the key in the words",async()=>{
  const fake=meta({...page,"GET 178/media":{data:[mine]},"DELETE m1":{error:{code:10,message:`No permission for ${KEY}`}}});
  const r=await run(fake);
  expect(r).toMatchObject({deleted:false,message:expect.stringContaining("not allowed")});
  expect(JSON.stringify(r)).not.toContain(KEY);
});
it("after no answer, believes only what Instagram lists, and never deletes twice",async()=>{
  const went=vi.fn().mockReturnValueOnce({data:[mine]}).mockReturnValue({data:[other]});
  const a=meta({...page,"GET 178/media":went,"DELETE m1":"timeout"});
  expect(await run(a)).toEqual({deleted:true});
  const b=meta({...page,"GET 178/media":{data:[mine]},"DELETE m1":"timeout"});
  expect(await run(b)).toEqual({deleted:false,message:"Meta did not answer."});
  expect([...a.deletes(),...b.deletes()]).toEqual(["DELETE m1","DELETE m1"]);
});
it("knows whether the key may delete",async()=>{
  const ask=(data:object[])=>canDeleteInstagram({token:KEY,fetcher:meta({"GET me/permissions":{data}}).fetcher});
  expect(await ask([{permission:"instagram_manage_contents",status:"granted"}])).toBe(true);
  expect(await ask([{permission:"instagram_manage_contents",status:"declined"},{permission:"instagram_basic",status:"granted"}])).toBe(false);
  expect(await canDeleteInstagram({token:KEY,fetcher:meta({"GET me/permissions":"timeout"}).fetcher})).toBe(false);
});
