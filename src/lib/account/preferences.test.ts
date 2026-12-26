import {describe,expect,it} from "vitest";
import {applyPreference,browserPreferences,mergePreferences,normalizePreference,parseStoredPreferences,type StoredPreferences} from "./preferences";

const AT="2026-12-25T12:00:00.000Z";
const LATER="2026-12-26T12:00:00.000Z";

describe("normalizePreference",()=>{
  it("canonicalises a board and keeps an empty board",()=>{
    expect(normalizePreference("board","threat:2,records:1,threat:3,bogus:2")).toBe("threat:2,records:1");
    expect(normalizePreference("board","none")).toBe("none");
  });
  it("keeps trackers in canonical form, an empty chosen list, and refuses junk",()=>{
    expect(normalizePreference("trackers","ab~list~AI%20labs~nvidia.openai.nvidia")).toBe("ab~list~AI%20labs~nvidia.openai");
    expect(normalizePreference("trackers","none")).toBe("none");
    expect(normalizePreference("trackers","BAD~~~")).toBeUndefined();
  });
  it("accepts only light or dark for the theme",()=>{
    expect(normalizePreference("theme","light")).toBe("light");
    expect(normalizePreference("theme","purple")).toBeUndefined();
  });
  it("treats null and an empty string as the site default",()=>{
    expect(normalizePreference("tracker",null)).toBeNull();
    expect(normalizePreference("tracker","")).toBeNull();
    expect(normalizePreference("tracker","nowhere:abc")).toBeNull();
  });
  it("refuses oversized values",()=>{
    expect(normalizePreference("board","x".repeat(3501))).toBeUndefined();
    expect(normalizePreference("trackers","x".repeat(3501))).toBeUndefined();
  });
});

describe("browserPreferences",()=>{
  it("reads only cookies that are set and valid",()=>{
    const jar:Record<string,string>={"fd-board":"threat:2","tide-theme":"purple","fd-trackers":"ab~ring~Mine~openai"};
    expect(browserPreferences((name)=>jar[name])).toEqual({board:"threat:2",trackers:"ab~ring~Mine~openai"});
  });
});

describe("mergePreferences",()=>{
  it("adopts this browser's choices when the account has none",()=>{
    const result=mergePreferences({},{board:"threat:2",theme:"light"},AT);
    expect(result.accountChanged).toBe(true);
    expect(result.account).toEqual({board:{value:"threat:2",at:AT},theme:{value:"light",at:AT}});
    expect(result.cookies).toEqual({});
    expect(result.replaced).toEqual({});
  });
  it("lets the account win field by field and reports what it replaced",()=>{
    const account:StoredPreferences={theme:{value:"dark",at:AT},tracker:{value:null,at:AT}};
    const result=mergePreferences(account,{theme:"light",board:"records:1"},LATER);
    expect(result.cookies).toEqual({theme:"dark",tracker:null});
    expect(result.replaced).toEqual({theme:"light"});
    expect(result.account.board).toEqual({value:"records:1",at:LATER});
    expect(result.account.theme).toEqual({value:"dark",at:AT});
  });
  it("changes nothing when browser and account agree",()=>{
    const account:StoredPreferences={theme:{value:"light",at:AT}};
    const result=mergePreferences(account,{theme:"light"},LATER);
    expect(result.accountChanged).toBe(false);
    expect(result.replaced).toEqual({});
  });
});

describe("stored preferences",()=>{
  it("drops entries that no longer validate",()=>{
    expect(parseStoredPreferences({theme:{value:"light",at:AT},trackers:{value:"BAD~~~",at:AT}})).toEqual({theme:{value:"light",at:AT}});
    expect(parseStoredPreferences("nonsense")).toEqual({});
  });
  it("keeps the newest change to a field",()=>{
    const next=applyPreference({theme:{value:"light",at:AT}},"theme","dark",LATER);
    expect(next.theme).toEqual({value:"dark",at:LATER});
  });
});
