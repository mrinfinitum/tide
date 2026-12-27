import {describe, expect, it} from "vitest";
import {paymentLink, supportLinks} from "./support";

describe("support payment links", () => {
  it("accepts Stripe Payment Links only", () => {
    expect(paymentLink("https://buy.stripe.com/test_abc123")).toBe("https://buy.stripe.com/test_abc123");
    expect(paymentLink("  https://buy.stripe.com/abc  ")).toBe("https://buy.stripe.com/abc");
  });
  it("refuses anything else, so a bad value never becomes a payment button", () => {
    for (const value of [undefined, null, "", "   ", "not a url", "http://buy.stripe.com/abc", "https://buy.stripe.com/",
      "https://buy.stripe.com.example.com/abc", "https://example.com/buy.stripe.com/abc", "javascript:alert(1)"]) {
      expect(paymentLink(value), String(value)).toBeNull();
    }
  });
  it("reads each link from its own variable and leaves an unset one off", () => {
    expect(supportLinks({SUPPORT_ONE_TIME_URL: "https://buy.stripe.com/one"})).toEqual({oneTime: "https://buy.stripe.com/one", monthly: null});
    expect(supportLinks({})).toEqual({oneTime: null, monthly: null});
  });
});
