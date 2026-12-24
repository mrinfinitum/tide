import {describe,expect,it} from "vitest";
import {base32,cidV1Raw,digestFile,niUri,sha256} from "./digest";

describe("digests",()=>{
  it("matches the published SHA-256 of empty input",()=>{
    expect(digestFile(new Uint8Array()).sha256).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  });
  it("matches the well-known CIDv1 raw CID of empty input",()=>{
    expect(cidV1Raw(sha256(new Uint8Array()))).toBe("bafkreihdwdcefgh4dqkjv67uzcmw7ojee6xedzdetojuzjevtenxquvyku");
  });
  it("encodes RFC 4648 base32 test vectors",()=>{
    const enc=(s:string)=>base32(new TextEncoder().encode(s));
    expect(enc("f")).toBe("my");
    expect(enc("foobar")).toBe("mzxw6ytboi");
  });
  it("builds RFC 6920 ni URIs with unpadded base64url",()=>{
    expect(niUri(sha256(new TextEncoder().encode("Hello World!")))).toBe("ni:///sha-256;f4OxZX_x_FO5LcGBSKHWXfwtSx-j1ncoSt3SABJtkGk");
  });
  it("rejects digests of the wrong length",()=>{
    expect(()=>cidV1Raw(new Uint8Array(20))).toThrow();
  });
});
