import {describe,expect,it} from "vitest";
import {addressKey,emailHashSet,cleanCode,codeHash,emailHash,isSameOrigin,newCode,newToken,normalizeEmail,safeEqual,sha256Hex} from "./tokens";

describe("tokens",()=>{
  it("makes distinct URL-safe tokens and stores only a 64-character hash",()=>{
    const a=newToken(),b=newToken();
    expect(a).not.toBe(b);
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(sha256Hex(a)).toMatch(/^[a-f0-9]{64}$/);
  });
  it("compares in constant time and handles different lengths",()=>{
    expect(safeEqual("abc","abc")).toBe(true);
    expect(safeEqual("abc","abcd")).toBe(false);
  });
});

describe("email",()=>{
  it("normalises case and spaces and rejects non-addresses",()=>{
    expect(normalizeEmail("  Ada@Example.COM ")).toBe("ada@example.com");
    expect(normalizeEmail("not an email")).toBeNull();
    expect(normalizeEmail(42)).toBeNull();
  });
  it("hashes the same address the same way under one key, differently under another",()=>{
    const one=emailHash("ada@example.com","key-one");
    expect(one).toMatch(/^[a-f0-9]{64}$/);
    expect(emailHash("ada@example.com","key-one")).toBe(one);
    expect(emailHash("ada@example.com","key-two")).not.toBe(one);
    expect(()=>emailHash("ada@example.com","")).toThrow();
  });
});

describe("address keys",()=>{
  it("change every UTC day",()=>{
    const day1=Date.parse("2026-12-25T23:00:00Z"),day2=Date.parse("2026-12-26T01:00:00Z");
    expect(addressKey("203.0.113.5","k",day1)).not.toBe(addressKey("203.0.113.5","k",day2));
  });
});

describe("same-origin check",()=>{
  it("accepts only an Origin that names the requested host",()=>{
    expect(isSameOrigin("https://frontierdrift.org","frontierdrift.org")).toBe(true);
    expect(isSameOrigin("https://evil.example","frontierdrift.org")).toBe(false);
    expect(isSameOrigin(null,"frontierdrift.org")).toBe(false);
    expect(isSameOrigin("not a url","frontierdrift.org")).toBe(false);
  });
});

describe("sign-up codes",()=>{
  it("are six digits",()=>{for(let i=0;i<50;i++)expect(newCode()).toMatch(/^\d{6}$/);});
  it("accept spaces and dashes but nothing else",()=>{
    expect(cleanCode(" 012 345 ")).toBe("012345");
    expect(cleanCode("012-345")).toBe("012345");
    expect(cleanCode("12345")).toBeNull();
    expect(cleanCode("12a456")).toBeNull();
    expect(cleanCode(123456)).toBeNull();
  });
  it("hash per address and per key",()=>{
    const a=codeHash("a".repeat(64),"123456","k1");
    expect(a).toMatch(/^[a-f0-9]{64}$/);
    expect(codeHash("b".repeat(64),"123456","k1")).not.toBe(a);
    expect(codeHash("a".repeat(64),"123456","k2")).not.toBe(a);
    expect(codeHash("a".repeat(64),"123457","k1")).not.toBe(a);
    expect(()=>codeHash("a".repeat(64),"123456","")).toThrow();
  });
});

describe("emailHashSet",()=>{
  it("hashes each listed address the way account emails are hashed, ignoring case, spaces and bad entries",()=>{
    const set=emailHashSet(" Ada@Example.com, not-an-email ,grace@example.com","key-one");
    expect(set).toEqual(new Set([emailHash("ada@example.com","key-one"),emailHash("grace@example.com","key-one")]));
  });
  it("is empty without a list or a key",()=>{
    expect(emailHashSet(undefined,"key-one").size).toBe(0);
    expect(emailHashSet("ada@example.com",null).size).toBe(0);
  });
});
