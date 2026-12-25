import {describe,expect,it} from "vitest";
import {parseConsent} from "./consent";

describe("analytics consent cookie",()=>{
  it("accepts only an explicit choice",()=>{
    expect(parseConsent("granted")).toBe("granted");
    expect(parseConsent("denied")).toBe("denied");
    expect(parseConsent(undefined)).toBeNull();
    expect(parseConsent("yes")).toBeNull();
    expect(parseConsent("")).toBeNull();
  });
});
