import {describe,expect,it,vi} from "vitest";
vi.mock("server-only",()=>({}));
import {createHash} from "node:crypto";
import {beginFlow,exchangeCode,missingScopes,open,readFlow,renewTokens,seal} from "./x-auth";

const KEY="server-key",CLIENT={id:"client",secret:"client-secret"},BACK="https://social.frontierdrift.org/api/social/x/callback";
const answer=(body:object,status=200)=>{const calls:{url:string;init:RequestInit}[]=[];
  return {calls,fetcher:(async(url:URL,init:RequestInit)=>{calls.push({url:String(url),init});return new Response(JSON.stringify(body),{status});}) as unknown as typeof fetch};};

describe("the X sign-in",()=>{
  it("seals tokens so only the same key, purpose and bytes open them",()=>{
    const sealed=seal("secret-token",KEY);
    expect(sealed).not.toContain("secret-token");
    expect(open(sealed,KEY)).toBe("secret-token");
    expect(open(sealed,"other")).toBeNull();
    expect(open(sealed,KEY,"x-flow-v1")).toBeNull();
    expect(open(`${sealed.slice(0,-2)}AA`,KEY)).toBeNull();
    expect(open("v1.a.b",KEY)).toBeNull();
  });
  it("asks X for exactly the permissions needed, with a one-time challenge",()=>{
    const {url,flow}=beginFlow(CLIENT,BACK,"acct"),q=new URL(url).searchParams;
    expect(url).toMatch(/^https:\/\/x\.com\/i\/oauth2\/authorize\?/);
    expect(url).toContain("scope=tweet.read%20tweet.write%20users.read%20media%20offline.access");
    expect(q.get("redirect_uri")).toBe(BACK);
    expect(q.get("code_challenge")).toBe(createHash("sha256").update(flow.verifier).digest("base64url"));
    expect(url).not.toContain(flow.verifier);
    expect(url).not.toContain(CLIENT.secret);
  });
  it("finishes only the sign-in the same owner started, in time, with X's state",()=>{
    const {flow}=beginFlow(CLIENT,BACK,"acct",1000),cookie=seal(JSON.stringify(flow),KEY,"x-flow-v1");
    expect(readFlow(cookie,KEY,flow.state,"acct",2000)).toEqual(flow);
    expect(readFlow(cookie,KEY,"other","acct",2000)).toBeNull();
    expect(readFlow(cookie,KEY,null,"acct",2000)).toBeNull();
    expect(readFlow(cookie,KEY,flow.state,"someone-else",2000)).toBeNull();
    expect(readFlow(cookie,KEY,flow.state,"acct",flow.expires+1)).toBeNull();
    expect(readFlow(undefined,KEY,flow.state,"acct",2000)).toBeNull();
  });
  it("trades the code for tokens with the secret in a header only",async()=>{
    const x=answer({access_token:"a",refresh_token:"r",expires_in:7200,scope:"tweet.read"});
    expect(await exchangeCode(CLIENT,"code","ver",BACK,x.fetcher)).toMatchObject({ok:true,tokens:{access:"a",refresh:"r"}});
    expect(x.calls[0].url).toBe("https://api.x.com/2/oauth2/token");
    expect(new Headers(x.calls[0].init.headers).get("authorization")).toBe(`Basic ${btoa("client:client-secret")}`);
    expect(Object.fromEntries(x.calls[0].init.body as URLSearchParams)).toEqual({grant_type:"authorization_code",code:"code",redirect_uri:BACK,code_verifier:"ver"});
  });
  it("refuses a sign-in that would stop after 2 hours, and keeps the old refresh token when X sends none",async()=>{
    const x=answer({access_token:"a",expires_in:7200});
    expect(await exchangeCode(CLIENT,"c","v",BACK,x.fetcher)).toMatchObject({ok:false});
    expect(await renewTokens(CLIENT,"old",x.fetcher)).toMatchObject({ok:true,tokens:{refresh:"old"}});
  });
  it("tells a sign-in that is over from X having a problem",async()=>{
    expect(await renewTokens(CLIENT,"r",answer({error:"invalid_request"},400).fetcher)).toMatchObject({ok:false,ended:true});
    expect(await renewTokens(CLIENT,"r",answer({},503).fetcher)).toMatchObject({ok:false,ended:false});
  });
  it("names missing permissions, and takes the older name for uploads",()=>{
    expect(missingScopes("tweet.read users.read offline.access")).toEqual(["tweet.write","media"]);
    expect(missingScopes("tweet.read tweet.write users.read media.write offline.access")).toEqual([]);
  });
});
