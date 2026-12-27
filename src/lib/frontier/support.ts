// Voluntary reader support. Each payment button is a Stripe Payment Link: a public checkout page on Stripe's own
// site, so card details never reach this one. A Payment Link has one fixed price (or, for one-time payments only,
// lets the payer type an amount), so every preset amount has its own link. The links are public addresses, not
// secrets, which is why they live here in code. To change one, create the new link in Stripe, replace it here and
// deactivate the old link in Stripe.

export type SupportFrequency = "one-time" | "monthly";

export interface SupportAmount {
  /** Whole US dollars charged by the link. */
  dollars: number;
  href: string;
}

export interface SupportPlan {
  frequency: SupportFrequency;
  label: string;
  amounts: SupportAmount[];
  /** A pay-what-you-want link, or null. Stripe allows that for one-time payments only. */
  other: string | null;
}

/** Stripe's host for Payment Links. Custom checkout domains are not accepted here. */
const PAYMENT_LINK_HOSTS = new Set(["buy.stripe.com"]);

/** A usable Payment Link, or null: only https addresses on Stripe's Payment Link host, so a typo never becomes a
 *  payment button that goes somewhere else. */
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

/** Keeps only amounts whose link passes the check above. */
function amounts(table: Array<[number, string]>): SupportAmount[] {
  return table.flatMap(([dollars, value]) => {
    const href = paymentLink(value);
    return href ? [{dollars, href}] : [];
  });
}

/** The links as created in the Frontier Drift Stripe account on 27 December 2026. */
export const SUPPORT_PLANS: SupportPlan[] = [
  {
    frequency: "one-time", label: "One-time",
    amounts: amounts([
      [5, "https://buy.stripe.com/fZueVd9cLgdr8hW4or97G06"],
      [10, "https://buy.stripe.com/5kQ6oH2On8KZfKoaMP97G07"],
      [25, "https://buy.stripe.com/eVqeVd1Kje5jeGk1cf97G08"],
      [50, "https://buy.stripe.com/fZu6oHex52mBdCgg7997G09"],
      [100, "https://buy.stripe.com/00w8wP88Hgdrbu808b97G0a"],
    ]),
    other: paymentLink("https://buy.stripe.com/bJeeVd74D8KZ55Kg7997G00"),
  },
  {
    frequency: "monthly", label: "Monthly",
    amounts: amounts([
      [5, "https://buy.stripe.com/dRm14n60zf9n7dS4or97G01"],
      [10, "https://buy.stripe.com/cNi7sLfB95yN41G7AD97G02"],
      [25, "https://buy.stripe.com/6oU28r2On5yN69O8EH97G03"],
      [50, "https://buy.stripe.com/4gMdR988H7GV8hWcUX97G04"],
      [100, "https://buy.stripe.com/14A28r4Wvf9neGkaMP97G05"],
    ]),
    other: null,
  },
];

/** The smallest amount the pay-what-you-want link accepts, as set in Stripe. */
export const SUPPORT_OTHER_MINIMUM = 1;

/** How long after a payment a refund can be asked for, with no reason needed. */
export const SUPPORT_REFUND_DAYS = 30;
