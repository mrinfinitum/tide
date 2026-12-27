import {describe,expect,it,vi} from "vitest";
import {SITEVERIFY_URL,acceptsSiteverify,bareHost,readTurnstileToken,turnstileConfig,turnstileSiteKey,verifyTurnstile} from "./turnstile";

const answer=(body:unknown,status=200)=>vi.fn(async()=>new Response(JSON.stringify(body),{status,headers:{"content-type":"application/json"}}));
const base={token:"tok",secret:"sec",remoteIp:"198.51.100.2",action:"signin" as const,hostname:"frontierdrift.org",strict:true};

describe("turnstile config",()=>{
  it("is on only with both keys, and never exposes the secret through the site key helper",()=>{
    expect(turnstileConfig({})).toBeNull();
    expect(turnstileConfig({TURNSTILE_SITE_KEY:"site"})).toBeNull();
    expect(turnstileConfig({TURNSTILE_SECRET_KEY:"secret"})).toBeNull();
    expect(turnstileConfig({TURNSTILE_SITE_KEY:" site ",TURNSTILE_SECRET_KEY:"secret"})).toEqual({siteKey:"site",secret:"secret"});
    expect(turnstileSiteKey({TURNSTILE_SITE_KEY:"site",TURNSTILE_SECRET_KEY:"secret"})).toBe("site");
    expect(turnstileSiteKey({TURNSTILE_SITE_KEY:"site"})).toBeNull();
  });
});

describe("readTurnstileToken",()=>{
  it("reads a plausible token and nothing else",()=>{
    expect(readTurnstileToken({turnstileToken:"abc"})).toBe("abc");
    expect(readTurnstileToken({turnstileToken:""})).toBeNull();
    expect(readTurnstileToken({turnstileToken:42})).toBeNull();
    expect(readTurnstileToken({turnstileToken:"x".repeat(2049)})).toBeNull();
    expect(readTurnstileToken(null)).toBeNull();
  });
  it("strips ports from hosts",()=>{
    expect(bareHost("localhost:3301")).toBe("localhost");
    expect(bareHost("FrontierDrift.org")).toBe("frontierdrift.org");
    expect(bareHost(null)).toBeNull();
  });
});

describe("acceptsSiteverify",()=>{
  const expected={action:"signup" as const,hostname:"frontierdrift.org",strict:true};
  it("needs success, the same action and the same host in strict mode",()=>{
    expect(acceptsSiteverify({success:true,action:"signup",hostname:"frontierdrift.org"},expected)).toBe(true);
    expect(acceptsSiteverify({success:true,action:"signin",hostname:"frontierdrift.org"},expected)).toBe(false);
    expect(acceptsSiteverify({success:true,action:"signup",hostname:"evil.example"},expected)).toBe(false);
    expect(acceptsSiteverify({success:false,action:"signup",hostname:"frontierdrift.org"},expected)).toBe(false);
    expect(acceptsSiteverify("nope",expected)).toBe(false);
  });
  it("checks only success outside production, where test keys report example.com",()=>{
    expect(acceptsSiteverify({success:true,action:"",hostname:"example.com"},{...expected,strict:false})).toBe(true);
    expect(acceptsSiteverify({success:false},{...expected,strict:false})).toBe(false);
  });
});

describe("verifyTurnstile",()=>{
  it("posts the secret, token and client address to Cloudflare and passes a good answer",async()=>{
    const fetcher=answer({success:true,action:"signin",hostname:"frontierdrift.org"});
    expect(await verifyTurnstile({...base,fetcher})).toBe("pass");
    const [url,init]=fetcher.mock.calls[0] as unknown as [string,RequestInit];
    expect(url).toBe(SITEVERIFY_URL);
    const form=init.body as URLSearchParams;
    expect([form.get("secret"),form.get("response"),form.get("remoteip")]).toEqual(["sec","tok","198.51.100.2"]);
  });
  it("fails a rejected or reused token",async()=>{
    expect(await verifyTurnstile({...base,fetcher:answer({success:false,"error-codes":["timeout-or-duplicate"]})})).toBe("fail");
    expect(await verifyTurnstile({...base,fetcher:answer({success:false,"error-codes":["invalid-input-response"]})})).toBe("fail");
  });
  it("reports Cloudflare outages and a wrong secret as unavailable, never as the visitor's failure",async()=>{
    expect(await verifyTurnstile({...base,fetcher:answer({success:false,"error-codes":["internal-error"]})})).toBe("unavailable");
    expect(await verifyTurnstile({...base,fetcher:answer({success:false,"error-codes":["invalid-input-secret"]})})).toBe("unavailable");
    expect(await verifyTurnstile({...base,fetcher:answer({},503)})).toBe("unavailable");
    expect(await verifyTurnstile({...base,fetcher:vi.fn(async()=>{throw new Error("network");})})).toBe("unavailable");
  });
});
