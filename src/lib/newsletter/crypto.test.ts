import {describe,expect,it} from "vitest";
import {emailHash} from "@/lib/account/tokens";
import {openEmail,readUnsubscribeToken,sealEmail,subscriberHash,unsubscribeToken} from "./crypto";

const KEY="test-server-key";
const ID="0f8e4c1a-2b3d-4e5f-8a9b-0c1d2e3f4a5b";

describe("newsletter crypto", () => {
  it("hashes an address the same way every time, and differently under another key", () => {
    const one=subscriberHash("ada@example.com",KEY);
    expect(one).toMatch(/^[0-9a-f]{64}$/);
    expect(subscriberHash("ada@example.com",KEY)).toBe(one);
    expect(subscriberHash("ada@example.com","other-key")).not.toBe(one);
    expect(subscriberHash("grace@example.com",KEY)).not.toBe(one);
  });
  it("never matches the accounts' email hash for the same address and key", () => {
    expect(subscriberHash("ada@example.com",KEY)).not.toBe(emailHash("ada@example.com",KEY));
  });
  it("seals an address so only the same key opens it", () => {
    const sealed=sealEmail("ada@example.com",KEY);
    expect(sealed.startsWith("v1.")).toBe(true);
    expect(sealed).not.toContain("ada");
    expect(openEmail(sealed,KEY)).toBe("ada@example.com");
    expect(openEmail(sealed,"other-key")).toBeNull();
    expect(sealEmail("ada@example.com",KEY)).not.toBe(sealed);
  });
  it("refuses tampered or malformed sealed values", () => {
    const [v,iv,tag,body]=sealEmail("ada@example.com",KEY).split(".");
    const flipped=body[0]==="A"?`B${body.slice(1)}`:`A${body.slice(1)}`;
    expect(openEmail([v,iv,tag,flipped].join("."),KEY)).toBeNull();
    expect(openEmail("v2.a.b.c",KEY)).toBeNull();
    expect(openEmail("v1.a.b",KEY)).toBeNull();
    expect(openEmail(`${[v,iv,tag,body].join(".")}.x`,KEY)).toBeNull();
  });
  it("accepts its own unsubscribe token and nothing else", () => {
    const token=unsubscribeToken(ID,KEY);
    expect(readUnsubscribeToken(token,KEY)).toBe(ID);
    expect(readUnsubscribeToken(token,"other-key")).toBeNull();
    expect(readUnsubscribeToken(token.replace(ID,"1f8e4c1a-2b3d-4e5f-8a9b-0c1d2e3f4a5b"),KEY)).toBeNull();
    expect(readUnsubscribeToken(`${token}x`,KEY)).toBeNull();
    expect(readUnsubscribeToken(`${token}.x`,KEY)).toBeNull();
    expect(readUnsubscribeToken("not-a-token",KEY)).toBeNull();
    expect(readUnsubscribeToken(42,KEY)).toBeNull();
    expect(()=>unsubscribeToken("not-a-uuid",KEY)).toThrow();
  });
  it("needs a server key", () => {
    expect(()=>subscriberHash("ada@example.com","")).toThrow();
  });
});
