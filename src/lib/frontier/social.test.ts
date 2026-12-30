import {describe,expect,it} from "vitest";
import {SOCIAL_PROFILES} from "./social";

describe("social profiles",()=>{
  it("lists Instagram, X and Facebook once each, over https on each site's own host",()=>{
    expect(SOCIAL_PROFILES.map((profile)=>profile.label)).toEqual(["Instagram","X","Facebook"]);
    const hosts=SOCIAL_PROFILES.map((profile)=>new URL(profile.href));
    for(const url of hosts)expect(url.protocol).toBe("https:");
    expect(hosts.map((url)=>url.hostname)).toEqual(["www.instagram.com","x.com","www.facebook.com"]);
    expect(new Set(SOCIAL_PROFILES.map((profile)=>profile.href)).size).toBe(SOCIAL_PROFILES.length);
  });
});
