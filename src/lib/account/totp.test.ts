import {describe,expect,it} from "vitest";
import {base32Decode,base32Encode,cleanTotpCode,hotp,matchTotp,newTotpSecret,openTotpSecret,sealTotpSecret,totpStep,totpUri} from "./totp";

// RFC 6238 appendix B uses the ASCII secret "12345678901234567890" (SHA-1). Its 8-digit values, last 6 digits
// for the 6-digit codes apps show: 59 s → 94287082, 1111111109 s → 07081804, 1234567890 s → 89005924.
const RFC_SECRET=new TextEncoder().encode("12345678901234567890");
const RFC_BASE32=base32Encode(RFC_SECRET);

describe("TOTP", () => {
  it("matches the RFC 6238 test values", () => {
    expect(hotp(RFC_SECRET,totpStep(59_000),8)).toBe("94287082");
    expect(hotp(RFC_SECRET,totpStep(1_111_111_109_000),8)).toBe("07081804");
    expect(hotp(RFC_SECRET,totpStep(1_234_567_890_000),8)).toBe("89005924");
    expect(hotp(RFC_SECRET,totpStep(59_000))).toBe("287082");
  });

  it("round-trips base32 and matches the RFC 4648 example", () => {
    expect(base32Encode(new TextEncoder().encode("foobar"))).toBe("MZXW6YTBOI");
    expect(Buffer.from(base32Decode("mzxw 6ytb-oi")!).toString()).toBe("foobar");
    expect(base32Decode("not base32!")).toBeNull();
    expect(base32Decode(newTotpSecret())).toHaveLength(20);
  });

  it("accepts a code one step either side of now, and no further", () => {
    const now=1_234_567_890_000;
    const step=totpStep(now);
    expect(matchTotp(RFC_BASE32,hotp(RFC_SECRET,step),now)).toBe(step);
    expect(matchTotp(RFC_BASE32,hotp(RFC_SECRET,step-1),now)).toBe(step-1);
    expect(matchTotp(RFC_BASE32,hotp(RFC_SECRET,step+1),now)).toBe(step+1);
    expect(matchTotp(RFC_BASE32,hotp(RFC_SECRET,step-2),now)).toBeNull();
  });

  it("refuses a code that was already used, or an older one", () => {
    const now=1_234_567_890_000;
    const step=totpStep(now);
    expect(matchTotp(RFC_BASE32,hotp(RFC_SECRET,step),now,step)).toBeNull();
    expect(matchTotp(RFC_BASE32,hotp(RFC_SECRET,step-1),now,step-1)).toBeNull();
    expect(matchTotp(RFC_BASE32,hotp(RFC_SECRET,step+1),now,step)).toBe(step+1);
  });

  it("cleans what people type", () => {
    expect(cleanTotpCode(" 123 456 ")).toBe("123456");
    expect(cleanTotpCode("123-456")).toBe("123456");
    expect(cleanTotpCode("12345")).toBeNull();
    expect(cleanTotpCode("12a456")).toBeNull();
    expect(cleanTotpCode(123456)).toBeNull();
  });

  it("builds an otpauth link that names the site, not the person", () => {
    const uri=totpUri("JBSWY3DPEHPK3PXP");
    expect(uri.startsWith("otpauth://totp/Frontier%20Drift%3AAccount?")).toBe(true);
    expect(new URL(uri).searchParams.get("secret")).toBe("JBSWY3DPEHPK3PXP");
    expect(new URL(uri).searchParams.get("issuer")).toBe("Frontier Drift");
  });

  it("stores the secret only encrypted, and only the right key opens it", () => {
    const secret=newTotpSecret();
    const sealed=sealTotpSecret(secret,"server-key-a");
    expect(sealed).not.toContain(secret);
    expect(sealTotpSecret(secret,"server-key-a")).not.toBe(sealed);
    expect(openTotpSecret(sealed,"server-key-a")).toBe(secret);
    expect(openTotpSecret(sealed,"server-key-b")).toBeNull();
    expect(openTotpSecret(sealed.slice(0,-2)+"AA","server-key-a")).toBeNull();
    expect(openTotpSecret("garbage","server-key-a")).toBeNull();
  });
});
