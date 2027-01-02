import {describe,expect,it,vi} from "vitest";
vi.mock("server-only",()=>({}));
import {parseContent,type Content} from "./content";
import {META_PAGE_ID} from "./meta";
import {instagramAccount,instagramProblem,publishInstagram,resolveContainer,sameCaption} from "./meta-publish";
import {SHA,still} from "./test-fixtures";

const content=(change:object={}):Content=>{const p=parseContent({...still,...change});if(!p.ok)throw new Error(p.errors.join());return p.content;};
const KEY="system-key",LINK="https://social.frontierdrift.org/api/social/media/x?signature=y";
type Answer=object|"timeout"|(()=>object|"timeout");
/** Fake Meta. Answers are keyed "METHOD path". Every call is recorded with its form fields. */
function meta(answers:Record<string,Answer>){
  const calls:{key:string;fields:Record<string,string>;auth:string;href:string}[]=[];
  const fetcher=(async(input:URL,init:RequestInit)=>{
    const url=new URL(input),key=`${init.method} ${url.pathname.replace(/^\/v[\d.]+\//,"")}`;
    calls.push({key,fields:Object.fromEntries(init.body as URLSearchParams??[]),auth:new Headers(init.headers).get("authorization")??"",href:url.href});
    const raw=answers[key],body=typeof raw==="function"?raw():raw;
    if(body==="timeout")throw new Error("timeout");
    return new Response(JSON.stringify(body??{error:{code:100,message:`unexpected ${key}`}}),{status:body&&!("error" in body)?200:400});
  }) as unknown as typeof fetch;
  return {calls,fetcher,keys:()=>calls.map((c)=>c.key)};
}
const refuse=(message:string)=>({error:{code:36003,message}});
const LIVE={id:"m1",permalink:"https://www.instagram.com/p/abc/",timestamp:"2027-01-02T18:00:00+0000",is_ai_generated:true};
const GOOD:Record<string,Answer>={"POST 178/media":{id:"c1"},"GET c1":{status_code:"FINISHED"},"POST 178/media_publish":{id:"m1"},"GET m1":LIVE};
const run=(fake:ReturnType<typeof meta>,c=content(),onContainer=async(_id:string)=>{})=>
  publishInstagram({token:KEY,account:"178",content:c,links:c.media.map((_,i)=>`${LINK}${i}`),onContainer,fetcher:fake.fetcher,wait:async()=>{}});
const publishes=(fake:ReturnType<typeof meta>)=>fake.keys().filter((k)=>k.endsWith("media_publish")).length;

describe("publishInstagram",()=>{
  it("posts exactly the accepted words, picture and AI label, and stores the container first",async()=>{
    const fake=meta(GOOD);
    const saved=vi.fn(async()=>{expect(publishes(fake)).toBe(0);});
    expect(await run(fake,content(),saved)).toEqual({state:"published",mediaId:"m1",url:LIVE.permalink,postedAt:"2027-01-02T18:00:00.000Z",aiLabel:true});
    expect(saved).toHaveBeenCalledExactlyOnceWith("c1");
    expect(fake.calls[0].fields).toEqual({image_url:`${LINK}0`,alt_text:still.media[0].alt,caption:still.captions.instagram,is_ai_generated:"true"});
    expect(fake.calls[2].fields).toEqual({creation_id:"c1"});
    for(const c of fake.calls){expect(c.auth).toBe(`Bearer ${KEY}`);expect(c.href).not.toContain(KEY);}
  });
  it("leaves the AI label out when the version has it off",async()=>{
    const fake=meta(GOOD);
    await run(fake,content({aiLabel:false}));
    expect(fake.calls[0].fields).not.toHaveProperty("is_ai_generated");
  });
  it("puts a carousel's caption and label on the post, and alt text on each slide",async()=>{
    let n=0;
    const fake=meta({...GOOD,"POST 178/media":()=>({id:++n<3?`s${n}`:"c1"})});
    const two=content({media:[still.media[0],{...still.media[0],sha256:"b".repeat(64),alt:"Second"}]});
    expect((await run(fake,two)).state).toBe("published");
    expect(fake.calls[1].fields).toEqual({image_url:`${LINK}1`,alt_text:"Second",is_carousel_item:"true"});
    expect(fake.calls[2].fields).toEqual({media_type:"CAROUSEL",children:"s1,s2",caption:still.captions.instagram,is_ai_generated:"true"});
  });
  it("publishes nothing when the picture is refused, not ready, or progress can't be saved",async()=>{
    for(const [answers,save] of [
      [{...GOOD,"POST 178/media":refuse("bad picture")},undefined],
      [{...GOOD,"GET c1":{status_code:"ERROR"}},undefined],
      [{...GOOD,"GET c1":{status_code:"IN_PROGRESS"}},undefined],
      [GOOD,async()=>{throw new Error("db");}],
    ] as [Record<string,Answer>,(()=>Promise<void>)|undefined][]){
      const fake=meta(answers);
      expect((await run(fake,content(),save)).state).toBe("failed");
      expect(publishes(fake)).toBe(0);
    }
  });
  it("never publishes twice: a lost answer is settled by reading",async()=>{
    let status="FINISHED";
    const fake=meta({...GOOD,"GET c1":()=>({status_code:status}),"POST 178/media_publish":()=>{status="PUBLISHED";return "timeout";},
      [`GET ${META_PAGE_ID}`]:{instagram_business_account:{id:"178"}},"GET 178/media":{data:[{...LIVE,timestamp:new Date().toISOString(),caption:still.captions.instagram}]}});
    expect(await run(fake)).toMatchObject({state:"published",mediaId:"m1",url:LIVE.permalink});
    expect(publishes(fake)).toBe(1);
  });
  it("says it is unsure after a lost answer, and failed only after a clear refusal",async()=>{
    const lost=meta({...GOOD,"POST 178/media_publish":"timeout"});
    expect((await run(lost)).state).toBe("unknown");
    expect(publishes(lost)).toBe(1);
    const refused=await run(meta({...GOOD,"POST 178/media_publish":refuse(`no ${KEY}`)}));
    expect(refused).toMatchObject({state:"failed"});
    expect(JSON.stringify(refused)).not.toContain(KEY);
  });
});

describe("resolveContainer",()=>{
  const ask=(answer:Answer)=>resolveContainer({token:KEY,container:"c1",caption:"x",since:new Date(),fetcher:meta({"GET c1":answer}).fetcher});
  it("frees the post only when Instagram says it did not go out",async()=>{
    expect((await ask({status_code:"FINISHED"})).state).toBe("failed");
    expect((await ask({status_code:"EXPIRED"})).state).toBe("failed");
    expect((await ask({status_code:"IN_PROGRESS"})).state).toBe("unknown");
    expect((await ask("timeout")).state).toBe("unknown");
    expect(await ask({status_code:"PUBLISHED"})).toMatchObject({state:"published",url:null});
  });
});

it("reads the account and its newest posts, for the already-live check",async()=>{
  const fake=meta({[`GET ${META_PAGE_ID}`]:{instagram_business_account:{id:"178"}},"GET 178/media":{data:[{...LIVE,caption:"Hello"}]}});
  expect(await instagramAccount({token:KEY,fetcher:fake.fetcher})).toMatchObject({ok:true,id:"178",recent:[{mediaId:"m1",caption:"Hello",url:LIVE.permalink}]});
});

it("treats captions as the same whatever their spacing, and never matches empty ones",()=>{
  expect(sameCaption("One.\n\nTwo.","One. Two. ")).toBe(true);
  expect(sameCaption("One","Two")).toBe(false);
  expect(sameCaption("","")).toBe(false);
  expect(sameCaption(null,undefined)).toBe(false);
});

describe("instagramProblem",()=>{
  const exact=()=>true;
  it("allows accepted feed pictures",()=>expect(instagramProblem(content(),exact)).toBeNull());
  it("refuses what Post now can't send",()=>{
    expect(instagramProblem(content({platforms:["x"],captions:{x:"a"}}),exact)).toMatch(/not planned/);
    expect(instagramProblem(content({placement:"reel",media:[{sha256:SHA,mime:"video/mp4",width:1080,height:1920,durationMs:5000,alt:""}]}),exact)).toMatch(/feed pictures only/);
    expect(instagramProblem(content({media:[{...still.media[0],mime:"image/png"}]}),exact)).toMatch(/JPEG/);
    expect(instagramProblem(content({media:[{...still.media[0],width:1080,height:1920}]}),exact)).toMatch(/4:5/);
    expect(instagramProblem(content({media:[{...still.media[0],alt:"a".repeat(1001)}]}),exact)).toMatch(/alt text/);
    expect(instagramProblem(content(),()=>false)).toMatch(/not stored/);
  });
});
