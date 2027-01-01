import {describe,expect,it} from "vitest";
import {bearerMatches} from "./token";

const TOKEN="0123456789abcdef".repeat(4);

describe("bearerMatches",()=>{
  it("accepts the exact token",()=>{
    expect(bearerMatches(TOKEN,`Bearer ${TOKEN}`)).toBe(true);
  });
  it("ignores a trailing newline on the stored token, as pasted from a token file",()=>{
    expect(bearerMatches(`${TOKEN}\n`,`Bearer ${TOKEN}`)).toBe(true);
    expect(bearerMatches(`  ${TOKEN}\r\n`,`bearer  ${TOKEN} `)).toBe(true);
  });
  it("refuses a wrong, missing or too-short token",()=>{
    expect(bearerMatches(TOKEN,`Bearer ${TOKEN.slice(1)}x`)).toBe(false);
    expect(bearerMatches(TOKEN,null)).toBe(false);
    expect(bearerMatches(TOKEN,"Bearer ")).toBe(false);
    expect(bearerMatches(undefined,`Bearer ${TOKEN}`)).toBe(false);
    expect(bearerMatches("short","Bearer short")).toBe(false);
  });
});
