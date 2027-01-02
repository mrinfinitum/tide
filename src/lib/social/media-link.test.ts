import {describe,expect,it} from "vitest";
import {mediaLinkValid,signedMediaPath} from "./media-link";

const SECRET="s".repeat(40),SHA="a".repeat(64),NOW=new Date("2027-01-02T12:00:00Z");
const parts=(path:string)=>{const u=new URL(path,"https://x.test");return {sha:u.pathname.split("/").at(-1)!,params:u.searchParams};};
const later=(minutes:number)=>new Date(NOW.getTime()+minutes*60_000);

describe("signed picture links",()=>{
  const {sha,params}=parts(signedMediaPath(SECRET,SHA,NOW));
  it("open the file they were made for, for an hour",()=>{
    expect(sha).toBe(SHA);
    expect(mediaLinkValid(SECRET,SHA,params,NOW)).toBe(true);
    expect(mediaLinkValid(`${SECRET}\n`,SHA,params,later(59))).toBe(true);
    expect(mediaLinkValid(SECRET,SHA,params,later(60))).toBe(false);
  });
  it("open nothing else, and can't be stretched or made without the secret",()=>{
    expect(mediaLinkValid(SECRET,"b".repeat(64),params,NOW)).toBe(false);
    const longer=new URLSearchParams(params);longer.set("expires",String(Number(params.get("expires"))+60));
    expect(mediaLinkValid(SECRET,SHA,longer,later(5))).toBe(false);
    expect(mediaLinkValid("t".repeat(40),SHA,params,NOW)).toBe(false);
    expect(mediaLinkValid(undefined,SHA,params,NOW)).toBe(false);
    expect(mediaLinkValid("",SHA,parts(signedMediaPath("",SHA,NOW)).params,NOW)).toBe(false);
    expect(mediaLinkValid(SECRET,SHA,new URLSearchParams(),NOW)).toBe(false);
  });
});
