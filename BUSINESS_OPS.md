# Frontier Drift business ops

The Frontier Drift business manager session owns this file. It covers money, entity, accounts and
outside writers for frontierdrift.org. It does not cover code: the code sessions own `src/`, `docs/`
and the database. It holds no secrets: no EIN, SSN, bank numbers or passwords. Those stay with
the owner.

## The rule (owner, 2026-12-25 and 2026-12-28)

- **Frontier Drift is the site only. It sells nothing and only accepts voluntary contributions.**
  Every page stays free, and paying never unlocks anything or gives the payer a say in what gets
  recorded.
- The site may link to its own free newsletter (`/newsletter`) and to the support page
  (`/supporters`). It has no pricing pages, paywalls or ads.
- **No Substack for anything** (owner, 2026-12-30): no newsletter there, no paid tier, no posts.
- It is called "support", never a "donation" to a charity. Frontier Drift LLC is not a 501(c)(3),
  and payments are not tax-deductible.
- **Nothing is shared with Qubisign** (the owner's separate paid product, `~/Projects/qubisign`): no
  links, billing, Stripe account, bank account, LLC, auth, database or email sender. Frontier Drift
  never rates, ranks or links to Qubisign.
- Drafts only. The owner sends every email, publishes every post and creates every account.

> **Rejected (owner, 2026-12-30):** `docs/PAID_BRIEFING_PLAN.md` (the paid Substack briefing, *The
> Frontier Brief*, at $10 a month) is not happening. Don't build or announce it.

## Entity: Frontier Drift LLC (Oklahoma)

| Item | Status |
|---|---|
| Articles of Organization | Approved (the filing PDFs are in `docs/filings/`, untracked) |
| EIN | Issued 2026-12-28. The IRS letter (CP 575) stays with the owner, never in this repo |
| Tax treatment | Single-member LLC, so by default taxed on the owner's personal return (Schedule C). Support payments count as business income **[confirm with a CPA]** |
| Oklahoma Annual Certificate | $25 a year, due each year on the date the LLC was formed |
| Registered agent | **[owner: record who it is]** |
| Bank account | **[owner: open it in the LLC's name; bring the EIN letter and the Articles]** |
| Bookkeeping | A free ledger to start. Frontier Drift's money never touches Qubisign's or personal accounts |
| CPA | Before the first tax return that includes LLC income |
| FinCEN BOI report | U.S.-formed LLCs exempt since March 2025 **[verify]** |

## Money: checklist

- [ ] **M1. Stripe: get back in** (OWNER). The account already exists: the 11 live Payment Links
      in `src/lib/frontier/support.ts` were created in it on 2026-12-27. Reset the password and turn
      on 2-step verification.
- [ ] **M2. Stripe: move the account onto the LLC** (OWNER types every ID). In Settings → Business,
      set:
      - business type: Company → single-member LLC
      - the exact legal name from the approved Articles
      - the EIN
      - the business address and phone number
      - the owner as representative

      Also set the industry to publishing/news. Describe the business accurately: "online publication;
      readers can make voluntary one-time or monthly payments; nothing is sold in return". Set the
      statement descriptor to `FRONTIERDRIFT.ORG`. If Stripe won't let you change the business type
      in Settings, ask Stripe support. Don't open a second account unless support says to.
- [ ] **M3. Payout bank account** → the LLC account (needs M2 and the bank account).
- [ ] **M4. Check the 11 links still work** after the change: open each one, cancel before paying,
      and check the payment page shows the LLC's name.
- [ ] **M5. USDC** (optional): in Settings → Payment methods, look for stablecoin payments and
      request access if it's offered. It's U.S. businesses only, 1.5%, and settles in USD. Turn it on
      only once Stripe approves it.
- [ ] **M6. Stripe tax forms**: check the 1099-K settings once there are payments. Ask the CPA
      whether Oklahoma sales tax applies to voluntary support **[verify]**.

What Stripe's reviewers check on the site: the site loads, it says what payments are for, it has a
contact route, and it shows the refund rule. `/supporters` has all four: a 30-day no-questions refund,
a contact line, the "not tax-deductible" note, and "unlocks nothing".

## Newsletter and outside writers

- [ ] **N1. Newsletter = a free weekly email from the site** (owner, 2026-12-30). The Substack
      account set up earlier (images in `docs/substack/`) stays unused. Owner: delete it or leave it
      dormant. Where it stands in code (2026-12-30):
      - **Built, switched off:** the sign-up box, the double opt-in confirmation email (plain text,
        via Resend, no tracking pixels), and the confirm and unsubscribe pages. It turns on only when
        `NEWSLETTER_ENABLED=1`, `DATABASE_URL`, `EMAIL_HASH_KEY`, `RESEND_API_KEY`, `EMAIL_FROM` and
        `ACCOUNT_RATE_KEY` are all set.
      - **Not built:** sending the weekly issue itself. That's a CODE task. Each issue needs a
        one-click unsubscribe link and a `List-Unsubscribe` header (Gmail and Yahoo require both
        for bulk senders).
- [ ] **N1a. Postal address in every issue** (OWNER). CAN-SPAM requires one once an email promotes
      anything, and a link to `/supporters` counts **[verify]**. Use a PO box or virtual mailbox
      in the LLC's name, not your home address.
- [ ] **N1b. Sender domain** (OWNER, in Resend): verify frontierdrift.org with SPF, DKIM and
      `_dmarc` (`v=DMARC1; p=none;`). Send from an address like `brief@frontierdrift.org`. Resend's
      free plan has a monthly and daily cap **[verify the current limits]**, so move to a paid plan
      before the list outgrows it.
- [ ] **N2. Columnist letters** to Gary Marcus and Ed Zitron are drafted in `docs/outreach/`. The
      owner sends them through each writer's public contact route when ready. Until either writer
      says yes, the site uses only headlines, short credited excerpts and links to their own sites.

## Done (for the record)

- 2026-12-26/27: support page built at `/supporters`: one-time and monthly, Stripe Payment Links,
  30-day refunds.
- 2026-12-26 onward: Economy hub with a Stablecoins section and home widget, added as a 9th nav item.
- 2026-12-28: entity and EIN done. The owner confirmed Frontier Drift and Qubisign stay separate.

Background plans are in the shared notes folder: `frontierdrift-supporter-plan-2026-12-25.md`
(money models, writers, USD/USDC) and `frontierdrift-economy-stablecoins-spec-2026-12-26.md`.
