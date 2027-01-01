import {describe,expect,it} from "vitest";
import {presignUrl,uriEncode} from "./sigv4";

describe("presignUrl",()=>{
  // AWS's published example: "Authenticating Requests: Using Query Parameters (AWS Signature Version 4)", Amazon S3 API
  // reference, GET examplebucket/test.txt on 24 May 2013 with the documentation's example keys.
  it("matches AWS's published presigned GET example",()=>{
    const url=presignUrl({
      method:"GET",
      url:"https://examplebucket.s3.amazonaws.com/test.txt",
      accessKeyId:"AKIAIOSFODNN7EXAMPLE",
      secretAccessKey:"wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
      region:"us-east-1",
      expiresSeconds:86400,
      now:new Date("2013-05-24T00:00:00Z"),
    });
    expect(url).toBe("https://examplebucket.s3.amazonaws.com/test.txt?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAIOSFODNN7EXAMPLE%2F20130524%2Fus-east-1%2Fs3%2Faws4_request&X-Amz-Date=20130524T000000Z&X-Amz-Expires=86400&X-Amz-SignedHeaders=host&X-Amz-Signature=aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404");
  });

  it("signs extra headers, so a PUT must send the same content type",()=>{
    const base={method:"PUT" as const,url:"https://acct.r2.cloudflarestorage.com/bucket/social/a.jpg",accessKeyId:"k",secretAccessKey:"s",region:"auto",expiresSeconds:900,now:new Date("2027-01-01T00:00:00Z")};
    const jpeg=presignUrl({...base,headers:{"Content-Type":"image/jpeg"}});
    const png=presignUrl({...base,headers:{"Content-Type":"image/png"}});
    expect(jpeg).toContain("X-Amz-SignedHeaders=content-type%3Bhost");
    expect(jpeg).not.toBe(png);
  });

  it("encodes like RFC 3986",()=>{
    expect(uriEncode("a b/c*(d)!'")).toBe("a%20b%2Fc%2A%28d%29%21%27");
    expect(uriEncode("a/b",false)).toBe("a/b");
  });
});
