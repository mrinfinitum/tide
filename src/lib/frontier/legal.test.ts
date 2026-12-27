import {describe, expect, it} from "vitest";
import {COPYRIGHT_LINE, LEGAL_LINKS, effectiveConsent, gpcRequested} from "./legal";
import {SITE_PAGES} from "./site-pages";
import {FOOTER_GROUPS, FOOTER_OMITTED} from "./nav";

describe("Global Privacy Control", () => {
  it("is requested only by the exact header value 1", () => {
    expect(gpcRequested("1")).toBe(true);
    expect(gpcRequested(" 1 ")).toBe(true);
    for (const value of [null, undefined, "", "0", "true", "yes"]) expect(gpcRequested(value)).toBe(false);
  });

  it("turns analytics off whatever was saved", () => {
    expect(effectiveConsent("granted", true)).toBe("denied");
    expect(effectiveConsent(null, true)).toBe("denied");
  });

  it("leaves the saved choice alone without the signal", () => {
    expect(effectiveConsent("granted", false)).toBe("granted");
    expect(effectiveConsent("denied", false)).toBe("denied");
    expect(effectiveConsent(null, false)).toBeNull();
  });
});

describe("legal links", () => {
  it("are all listed site pages", () => {
    const paths = new Set(SITE_PAGES.map((page) => page.path));
    for (const link of LEGAL_LINKS) expect(paths.has(link.href), link.href).toBe(true);
  });

  it("are left out of the subject columns, because the bottom line links them", () => {
    const columns = new Set<string>(FOOTER_GROUPS.flatMap((group) => group.links.map(([, href]) => href)));
    for (const link of LEGAL_LINKS) {
      expect(columns.has(link.href), link.href).toBe(false);
      expect((FOOTER_OMITTED as readonly string[]).includes(link.href), link.href).toBe(true);
    }
  });

  it("include the pages US state privacy law expects", () => {
    const hrefs = LEGAL_LINKS.map((link) => link.href);
    expect(hrefs).toEqual(expect.arrayContaining(["/terms", "/privacy", "/do-not-sell"]));
  });

  it("carry the 2027 copyright", () => {
    expect(COPYRIGHT_LINE).toBe("© 2027 Frontier Drift");
  });
});
