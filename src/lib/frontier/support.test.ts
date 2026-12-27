import {describe, expect, it} from "vitest";
import {paymentLink, SUPPORT_PLANS} from "./support";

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
});

describe("support plans", () => {
  const byFrequency = Object.fromEntries(SUPPORT_PLANS.map((plan) => [plan.frequency, plan]));

  it("offers one-time and monthly, one-time first", () => {
    expect(SUPPORT_PLANS.map((plan) => plan.frequency)).toEqual(["one-time", "monthly"]);
  });
  it("offers $5, $10, $25, $50 and $100 in each, every one a valid link", () => {
    for (const plan of SUPPORT_PLANS) {
      expect(plan.amounts.map((amount) => amount.dollars), plan.label).toEqual([5, 10, 25, 50, 100]);
      for (const amount of plan.amounts) expect(paymentLink(amount.href)).toBe(amount.href);
    }
  });
  it("has another amount for one-time only, because Stripe subscriptions need a fixed price", () => {
    expect(byFrequency["one-time"].other).not.toBeNull();
    expect(byFrequency.monthly.other).toBeNull();
  });
  it("never sends two buttons to the same checkout", () => {
    const links = SUPPORT_PLANS.flatMap((plan) => [...plan.amounts.map((amount) => amount.href), ...(plan.other ? [plan.other] : [])]);
    expect(new Set(links).size).toBe(links.length);
    expect(links).toHaveLength(11);
  });
});
