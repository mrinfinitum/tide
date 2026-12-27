import {describe,expect,it} from "vitest";
import {dailySignups,isAccountId,isSetUp,signInMethods,signupSummary,type AdminAccount} from "./admin-stats";

const account=(over:Partial<AdminAccount>):AdminAccount=>({id:"00000000-0000-4000-8000-000000000000",createdAt:"2026-12-27T10:00:00.000Z",lastSeenAt:"2026-12-27T10:00:00.000Z",emailLinked:false,hasPassword:false,passkeys:0,activeSessions:0,settingsSaved:false,...over});
const now=new Date("2026-12-27T15:00:00.000Z");

describe("dailySignups",()=>{
  it("counts sign-ups per UTC day, oldest first, with empty days kept",()=>{
    const series=dailySignups([account({createdAt:"2026-12-27T00:30:00.000Z"}),account({createdAt:"2026-12-27T23:59:00.000Z"}),account({createdAt:"2026-12-25T12:00:00.000Z"})],now,3);
    expect(series).toEqual([{day:"2026-12-25",count:1},{day:"2026-12-26",count:0},{day:"2026-12-27",count:2}]);
  });
  it("ignores sign-ups outside the window and unreadable dates",()=>{
    const series=dailySignups([account({createdAt:"2026-11-01T00:00:00.000Z"}),account({createdAt:"not a date"})],now,30);
    expect(series).toHaveLength(30);
    expect(series.reduce((sum,d)=>sum+d.count,0)).toBe(0);
    expect(series[0].day).toBe("2026-11-28");
  });
});

describe("account labels",()=>{
  it("treats an account as set up only with both an email and a password",()=>{
    expect(isSetUp({emailLinked:true,hasPassword:true})).toBe(true);
    expect(isSetUp({emailLinked:true,hasPassword:false})).toBe(false);
    expect(isSetUp({emailLinked:false,hasPassword:true})).toBe(false);
  });
  it("lists sign-in methods in a fixed order",()=>{
    expect(signInMethods({hasPassword:true,passkeys:2,emailLinked:true})).toEqual(["Password","2 passkeys","Email code"]);
    expect(signInMethods({hasPassword:false,passkeys:1,emailLinked:false})).toEqual(["Passkey"]);
    expect(signInMethods({hasPassword:false,passkeys:0,emailLinked:false})).toEqual([]);
    expect(signInMethods({hasPassword:true,hasTotp:true,passkeys:0,emailLinked:true})).toEqual(["Password","Authenticator app","Email code"]);
  });
});

describe("signupSummary",()=>{
  it("counts recent sign-ups, set-up accounts and recent visitors",()=>{
    const rows=[
      account({createdAt:"2026-12-26T00:00:00.000Z",emailLinked:true,hasPassword:true}),
      account({createdAt:"2026-12-10T00:00:00.000Z",lastSeenAt:"2026-12-25T00:00:00.000Z"}),
      account({createdAt:"2026-10-01T00:00:00.000Z",lastSeenAt:"2026-10-02T00:00:00.000Z"}),
    ];
    expect(signupSummary(rows,3,now)).toEqual({total:3,last7:1,last30:2,setUp:1,activeLast7:2});
  });
});

describe("isAccountId",()=>{
  it("accepts UUIDs only",()=>{
    expect(isAccountId("3f2b8c1e-9a4d-4c2e-8f1a-0b2c3d4e5f60")).toBe(true);
    expect(isAccountId("3f2b8c1e-9a4d-4c2e-8f1a-0b2c3d4e5f60' or 1=1")).toBe(false);
    expect(isAccountId(null)).toBe(false);
  });
});
