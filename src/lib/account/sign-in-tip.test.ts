import {describe,expect,it} from "vitest";
import {SIGN_IN_TIP_MAX_AGE,shouldShowSignInTip,signInTipDismissed} from "./sign-in-tip";

const base={signedIn:false,before:"a",after:"b",shown:false,dismissed:false};

describe("sign-in tip", () => {
  it("shows to a signed-out visitor right after the board changed", () => {
    expect(shouldShowSignInTip(base)).toBe(true);
  });
  it("never shows to someone signed in", () => {
    expect(shouldShowSignInTip({...base,signedIn:true})).toBe(false);
  });
  it("does not show when nothing changed", () => {
    expect(shouldShowSignInTip({...base,after:"a"})).toBe(false);
  });
  it("shows once per page view", () => {
    expect(shouldShowSignInTip({...base,shown:true})).toBe(false);
  });
  it("stays hidden after Not now", () => {
    expect(shouldShowSignInTip({...base,dismissed:true})).toBe(false);
  });
  it("reads the Not now cookie and ignores look-alikes", () => {
    expect(signInTipDismissed("fd-board=x; fd-signin-tip=later")).toBe(true);
    expect(signInTipDismissed("fd-signin-tip=later")).toBe(true);
    expect(signInTipDismissed("fd-board=x; fd-signin-tip=")).toBe(false);
    expect(signInTipDismissed("fd-signin-tips=later; x=1")).toBe(false);
    expect(signInTipDismissed("")).toBe(false);
  });
  it("keeps Not now for 90 days", () => {
    expect(SIGN_IN_TIP_MAX_AGE).toBe(90*86400);
  });
});
