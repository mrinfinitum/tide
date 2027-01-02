import {beforeEach,describe,expect,it,vi} from "vitest";
vi.mock("server-only",()=>({}));
const store=vi.hoisted(()=>({claimRenewal:vi.fn(),releaseRenewal:vi.fn(),saveRenewal:vi.fn(),xConnection:vi.fn()}));
vi.mock("./x-store",()=>store);
vi.mock("./config",()=>({xClient:()=>({id:"i",secret:"s"})}));
vi.mock("@/lib/account/config",()=>({emailKey:()=>"server-key"}));
import {X_SCOPES,open,seal} from "./x-auth";
import {xAccess} from "./x-connection";

const row=(minutes:number,change:object={})=>({userId:"42",username:"frontier_drift",accessSealed:seal("old-access","server-key"),refreshSealed:seal("old-refresh","server-key"),
  expiresAt:new Date(Date.now()+minutes*60_000).toISOString(),scopes:X_SCOPES.join(" "),connectedAt:"",checkedAt:null,...change});
const renew=(status=200,body:object={access_token:"new-access",refresh_token:"new-refresh",expires_in:7200})=>vi.fn(async()=>new Response(JSON.stringify(body),{status}));
const use=(fetcher:unknown)=>xAccess({fetcher:fetcher as typeof fetch,wait:async()=>{}});
beforeEach(()=>vi.resetAllMocks());

describe("xAccess",()=>{
  it("uses a token that still has time, without calling X",async()=>{
    store.xConnection.mockResolvedValue(row(60));const fetcher=renew();
    expect(await use(fetcher)).toEqual({ok:true,token:"old-access",userId:"42"});
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("renews one that is running out, and stores both new tokens sealed before using them",async()=>{
    const old=row(5);store.xConnection.mockResolvedValue(old);store.claimRenewal.mockResolvedValue(old);
    expect(await use(renew())).toEqual({ok:true,token:"new-access",userId:"42"});
    const [previous,saved]=store.saveRenewal.mock.calls[0];
    expect(previous).toBe(old.refreshSealed);
    expect([open(saved.accessSealed,"server-key"),open(saved.refreshSealed,"server-key")]).toEqual(["new-access","new-refresh"]);
  });
  it("waits for another request's renewal instead of renewing twice",async()=>{
    store.xConnection.mockResolvedValueOnce(row(5)).mockResolvedValue(row(110,{accessSealed:seal("theirs","server-key")}));store.claimRenewal.mockResolvedValue(null);
    const fetcher=renew();
    expect(await use(fetcher)).toMatchObject({ok:true,token:"theirs"});
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("says when the owner has to connect again, and lets go of the renewal",async()=>{
    store.xConnection.mockResolvedValue(row(5));store.claimRenewal.mockResolvedValue(row(5));
    expect(await use(renew(400,{error_description:"Value passed for the token was invalid."}))).toMatchObject({ok:false,problem:expect.stringMatching(/Connect X again/)});
    expect(store.releaseRenewal).toHaveBeenCalledOnce();
    store.xConnection.mockResolvedValue(null);
    expect(await use(renew())).toMatchObject({ok:false,problem:expect.stringMatching(/not connected/)});
    store.xConnection.mockResolvedValue(row(60,{scopes:"tweet.read"}));
    expect(await use(renew())).toMatchObject({ok:false,problem:expect.stringMatching(/tweet\.write/)});
  });
});
