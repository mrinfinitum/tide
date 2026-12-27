// Voluntary reader support. The payment pages are Stripe Payment Links, set in the host's environment
// (SUPPORT_ONE_TIME_URL, SUPPORT_MONTHLY_URL) rather than in code. The page is built at deploy time, so a new or
// changed link shows after the next deploy. Card details never reach this site: the buttons send readers to
// Stripe's own checkout page.

export interface SupportLinks {oneTime: string | null; monthly: string | null}

/** Stripe's host for Payment Links. Custom checkout domains are not accepted here. */
const PAYMENT_LINK_HOSTS = new Set(["buy.stripe.com"]);

/** A usable Payment Link, or null: only https addresses on Stripe's Payment Link host, so a typo or a stray value
 *  in the environment never becomes a payment button that goes somewhere else. */
export function paymentLink(value: string | null | undefined): string | null {
  const text = value?.trim();
  if (!text) return null;
  try {
    const url = new URL(text);
    return url.protocol === "https:" && PAYMENT_LINK_HOSTS.has(url.hostname) && url.pathname.length > 1 ? url.toString() : null;
  } catch {
    return null;
  }
}

export function supportLinks(env: Record<string, string | undefined> = process.env): SupportLinks {
  return {oneTime: paymentLink(env.SUPPORT_ONE_TIME_URL), monthly: paymentLink(env.SUPPORT_MONTHLY_URL)};
}

/** How long after a payment a refund can be asked for, with no reason needed. */
export const SUPPORT_REFUND_DAYS = 30;
