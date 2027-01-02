import {describe,expect,it,vi} from "vitest";
vi.mock("server-only",()=>({}));
vi.mock("./x-live",()=>({xPostUrl:(id:string)=>`https://x.com/frontier_drift/status/${id}`}));
import {parseContent,type Content} from "./content";
import {SHA,still} from "./test-fixtures";
import {publishX,xProblem} from "./x-publish";

const content=(change:object={}):Content=>{const p=parseContent({...still,...change});if(!p.ok)throw new Error(p.errors.join());return p.content;};
const VIDEO="b".repeat(64),TOKEN="x-token";
const reel=(change:object={})=>content({placement:"reel",platforms:["x"],captions:{x:"A reel."},media:[{sha256:VIDEO,mime:"video/mp4",width:1080,height:1920,durationMs:20000,alt:""}],...change});
type Answer=object|"timeout"|(()=>object|"timeout");
const status=(code:number,body:object={title:"No",detail:"No."})=>({__status:code,...body});
/** Fake X. Answers are keyed "METHOD path". */
function x(answers:Record<string,Answer>){
  const calls:{key:string;json:Record<string,unknown>|null;form:FormData|null;headers:Headers;href:string}[]=[];
  const fetcher=(async(input:URL,init:RequestInit)=>{
    const url=new URL(input),key=`${init.method} ${url.pathname.replace("/2/","")}`;
    calls.push({key,json:typeof init.body==="string"?JSON.parse(init.body):null,form:init.body instanceof FormData?init.body:null,headers:new Headers(init.headers),href:url.href});
    const raw=answers[key]??status(404),body=typeof raw==="function"?raw():raw;
    if(body==="timeout")throw new Error("timeout");
    const {__status=200,...rest}=body as {__status?:number};
    return new Response(JSON.stringify(rest),{status:__status});
  }) as unknown as typeof fetch;
  return {calls,fetcher,keys:()=>calls.map((c)=>c.key)};
}
const ID="2007000000000000000";
const GOOD:Record<string,Answer>={"POST media/upload":{data:{id:"m1"}},"POST media/metadata":{data:{id:"m1"}},"POST tweets":{__status:201,data:{id:ID,text:"t"}},
  "POST media/upload/initialize":{data:{id:"v1"}},"POST media/upload/v1/append":{data:{}},"POST media/upload/v1/finalize":{data:{id:"v1",processing_info:{state:"pending",check_after_secs:1}}},"GET media/upload":{data:{id:"v1",processing_info:{state:"succeeded"}}}};
const source=(parts:string[])=>async()=>({bytes:parts.join("").length,parts:parts.length,read:async(i:number)=>new TextEncoder().encode(parts[i])});
const run=(fake:ReturnType<typeof x>,c=content(),change:Partial<Parameters<typeof publishX>[0]>={})=>publishX({token:TOKEN,content:c,attemptId:"try-1",file:source(["pic"]),onReady:async()=>{},
  find:async()=>({ok:true,post:null}),fetcher:fake.fetcher,wait:async()=>{},...change});
const creates=(fake:ReturnType<typeof x>)=>fake.keys().filter((k)=>k==="POST tweets").length;

describe("publishX",()=>{
  it("uploads the picture, adds its alt text, then posts the accepted words with the AI label",async()=>{
    const fake=x(GOOD),ready=vi.fn(async()=>{expect(creates(fake)).toBe(0);});
    expect(await run(fake,content(),{onReady:ready})).toMatchObject({state:"published",mediaId:ID,url:`https://x.com/frontier_drift/status/${ID}`,postedAt:expect.stringMatching(/^202\d-/)});
    expect(ready).toHaveBeenCalledOnce();
    expect(fake.keys()).toEqual(["POST media/upload","POST media/metadata","POST tweets"]);
    expect(fake.calls[0].form?.get("media_category")).toBe("tweet_image");
    expect(fake.calls[1].json).toEqual({id:"m1",metadata:{alt_text:{text:still.media[0].alt}}});
    expect(fake.calls[2].json).toEqual({text:still.captions.x,media:{media_ids:["m1"]},made_with_ai:true});
    expect(fake.calls[2].headers.get("idempotency-key")).toBe("try-1");
    for(const c of fake.calls){expect(c.headers.get("authorization")).toBe(`Bearer ${TOKEN}`);expect(c.href).not.toContain(TOKEN);}
  });
  it("leaves the AI label out when the version has it off",async()=>{
    const fake=x(GOOD);
    await run(fake,content({aiLabel:false}));
    expect(fake.calls.at(-1)!.json).not.toHaveProperty("made_with_ai");
  });
  it("sends a video part by part and waits until X has it ready",async()=>{
    let n=0;
    const fake=x({...GOOD,"GET media/upload":()=>({data:{processing_info:{state:++n<3?"in_progress":"succeeded",check_after_secs:1}}})});
    expect((await run(fake,reel(),{file:source(["aaa","bb"])})).state).toBe("published");
    expect(fake.calls[0].json).toEqual({media_type:"video/mp4",media_category:"tweet_video",total_bytes:5});
    expect(fake.calls.filter((c)=>c.key.endsWith("append")).map((c)=>c.form?.get("segment_index"))).toEqual(["0","1"]);
    expect(fake.keys().filter((k)=>k==="GET media/upload")).toHaveLength(3);
    expect(fake.calls.at(-1)!.json).toMatchObject({media:{media_ids:["v1"]}});
  });
  it("posts nothing when an upload, the alt text, the video or the saving step fails",async()=>{
    const runs:[Record<string,Answer>,Content,object?][]=[
      [{"POST media/upload":status(403)},content()],[{"POST media/upload":"timeout"},content()],[{"POST media/metadata":status(500)},content()],
      [{"GET media/upload":{data:{processing_info:{state:"failed",error:{message:"Bad size"}}}}},reel()],
      [{"GET media/upload":{data:{processing_info:{state:"pending",check_after_secs:15}}}},reel()],
      [{},content(),{onReady:async()=>{throw new Error("db");}}],[{},content(),{file:async()=>null}]];
    for(const [answers,c,change] of runs){const fake=x({...GOOD,...answers});expect((await run(fake,c,change)).state).toBe("failed");expect(creates(fake)).toBe(0);}
  });
  it("never posts twice: a clear refusal fails, and an unclear answer is settled by reading",async()=>{
    for(const code of [400,402,403,429]){const fake=x({...GOOD,"POST tweets":status(code)});expect((await run(fake)).state).toBe("failed");expect(creates(fake)).toBe(1);}
    for(const unclear of ["timeout",status(503),status(409),{data:{}}] as Answer[]){
      const fake=x({...GOOD,"POST tweets":unclear});
      expect((await run(fake)).state).toBe("unknown");expect(creates(fake)).toBe(1);
      expect(await run(x({...GOOD,"POST tweets":unclear}),content(),{find:async()=>({ok:true,post:{id:"5",postedAt:"2027-01-02T00:00:00Z"}})})).toMatchObject({state:"published",mediaId:"5"});
    }
  });
  it("says in words when the X account is out of credit, without the token",async()=>{
    const r=await run(x({...GOOD,"POST tweets":status(402,{title:"CreditsDepleted",detail:`No credits for ${TOKEN}`})}));
    expect(r).toMatchObject({message:expect.stringContaining("out of credit")});
    expect(JSON.stringify(r)).not.toContain(TOKEN);
  });
});

describe("xProblem",()=>{
  const all=()=>true;
  it("takes accepted pictures and reels whose exact file is stored",()=>{
    expect(xProblem(content(),all)).toBeNull();
    expect(xProblem(reel(),all)).toBeNull();
    expect(xProblem(reel(),()=>false)).toMatch(/full-size video/);
    expect(xProblem(content(),(s)=>s!==SHA)).toMatch(/full-size picture/);
  });
  it("refuses links, empty words, other platforms and more than 4 pictures",()=>{
    expect(xProblem(content({captions:{...still.captions,x:"Source: Nippon.com"}}),all)).toMatch(/Nippon\.com/);
    expect(xProblem(content({captions:{...still.captions,x:" "}}),all)).toMatch(/empty/);
    expect(xProblem(content({platforms:["instagram"],captions:{instagram:"Words."}}),all)).toMatch(/not planned/);
    expect(xProblem(content({media:Array.from({length:5},(_,i)=>({...still.media[0],sha256:String(i).repeat(64)}))}),all)).toMatch(/up to 4/);
  });
});
