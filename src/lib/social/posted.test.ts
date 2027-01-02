import {describe,expect,it} from "vitest";
import {parseContent} from "./content";
import {centralDate,groupByDay,importItemSchema,postedFromVersion,reportedTime,summarize,xPostTime,type PostedRecord} from "./posted";
import {still} from "./test-fixtures";

const rec=(over:Partial<PostedRecord>):PostedRecord=>({id:"1",platform:"instagram",url:"https://www.instagram.com/p/A/",postedOn:"2026-12-25",postedAt:null,
  label:"A",kind:"post",series:"2045",caption:null,aiLabel:true,mediaSha256:null,versionId:null,source:"import",removedAt:null,...over});

describe("centralDate",()=>{
  it("uses the US Central calendar day",()=>{
    expect(centralDate("2026-12-26T04:30:00Z")).toBe("2026-12-25");
    expect(centralDate("2026-12-26T06:30:00Z")).toBe("2026-12-26");
  });
});

describe("xPostTime",()=>{
  it("reads the creation time from an X post id",()=>{
    // An id built from a known time reads back as that time.
    const ms=Date.parse("2027-01-01T18:00:00.123Z");
    const id=(BigInt(ms)-BigInt("1288834974657"))<<BigInt(22)|BigInt(12345);
    expect(xPostTime(`https://x.com/frontier_drift/status/${id}`)).toBe("2027-01-01T18:00:00.123Z");
    // The pinned About post, logged as posted on X on 26-27 Dec 2026.
    expect(xPostTime("https://x.com/frontier_drift/status/2137047831168815584")).toBe("2026-12-27T04:48:02.036Z");
    expect(xPostTime("https://x.com/frontier_drift")).toBeNull();
  });
});

describe("reportedTime",()=>{
  const now=new Date("2027-01-02T19:01:00Z"),versionCreatedAt="2027-01-02T14:00:00Z",ig={platform:"instagram" as const,url:"https://www.instagram.com/p/A/",versionCreatedAt};
  it("uses the time given, in any time zone, and says when none is known",()=>{
    expect(reportedTime({...ig,postedAt:"2027-01-02T09:00:00-06:00"},now)).toEqual({ok:true,at:"2027-01-02T15:00:00.000Z"});
    expect(reportedTime(ig,now)).toEqual({ok:true,at:null});
  });
  it("takes an X post's time from its link, over the one given",()=>{
    const ms=Date.parse("2027-01-02T18:00:05.000Z"),id=(BigInt(ms)-BigInt("1288834974657"))<<BigInt(22);
    expect(reportedTime({platform:"x",url:`https://x.com/frontier_drift/status/${id}`,postedAt:"2027-01-02T15:00:00Z",versionCreatedAt},now)).toEqual({ok:true,at:"2027-01-02T18:00:05.000Z"});
  });
  it("refuses a time in the future or before the version existed",()=>{
    expect(reportedTime({...ig,postedAt:"2027-01-02T20:00:00Z"},now).ok).toBe(false);
    expect(reportedTime({...ig,postedAt:"2027-01-02T13:59:00Z"},now).ok).toBe(false);
  });
});

describe("importItemSchema",()=>{
  const base={platform:"instagram",url:"https://www.instagram.com/p/DhYeXRxvUnc/",postedOn:"2026-12-25",label:"About",kind:"carousel"};
  it("accepts a past post and fills the optional fields",()=>{
    expect(importItemSchema.parse(base)).toMatchObject({postedAt:null,series:null,caption:null,aiLabel:null,mediaSha256:null,removedAt:null});
  });
  it("refuses a link from another platform and a time on a different Central day",()=>{
    expect(importItemSchema.safeParse({...base,url:"https://x.com/frontier_drift/status/1"}).success).toBe(false);
    expect(importItemSchema.safeParse({...base,postedAt:"2026-12-26T12:00:00Z"}).success).toBe(false);
    expect(importItemSchema.safeParse({...base,postedAt:"2026-12-25T18:00:00Z"}).success).toBe(true);
  });
});

describe("postedFromVersion",()=>{
  it("describes an approved still as a post, and a YouTube upload as a short",()=>{
    const parsed=parseContent(still);
    if(!parsed.ok)throw new Error("fixture");
    expect(postedFromVersion(parsed.content,"Quiet street","instagram","2027-01-05T18:01:00Z")).toMatchObject({kind:"post",postedOn:"2027-01-05",series:"2045",aiLabel:true,caption:still.captions.instagram});
    expect(postedFromVersion(parsed.content,"Quiet street","youtube","2027-01-05T18:01:00Z").kind).toBe("short");
  });
});

describe("groupByDay and summarize",()=>{
  const records=[
    rec({id:"1",postedOn:"2026-12-25",postedAt:"2026-12-25T15:00:00Z",label:"Morning"}),
    rec({id:"2",postedOn:"2026-12-25",postedAt:"2026-12-25T23:00:00Z",label:"Evening"}),
    rec({id:"3",postedOn:"2026-12-25",label:"Untimed"}),
    rec({id:"4",platform:"x",url:"https://x.com/frontier_drift/status/1",postedOn:"2026-12-31",label:"News"}),
    rec({id:"5",postedOn:"2026-12-20",label:"Old removed",removedAt:"2026-12-30T00:00:00Z"}),
  ];
  it("puts days newest first, and timed posts before untimed ones, newest first",()=>{
    const days=groupByDay(records);
    expect(days.map((d)=>d.date)).toEqual(["2026-12-31","2026-12-25","2026-12-20"]);
    expect(days[1].byPlatform.instagram.map((r)=>r.label)).toEqual(["Evening","Morning","Untimed"]);
    expect(days[0].byPlatform.x).toHaveLength(1);
  });
  it("counts live and removed posts, and the last 7 days",()=>{
    const s=summarize(records,"2026-12-31");
    expect(s.find((x)=>x.platform==="instagram")).toEqual({platform:"instagram",live:3,removed:1,last7:3,latest:"2026-12-25"});
    expect(s.find((x)=>x.platform==="x")).toMatchObject({live:1,last7:1});
    expect(s.find((x)=>x.platform==="youtube")).toEqual({platform:"youtube",live:0,removed:0,last7:0,latest:null});
  });
});
