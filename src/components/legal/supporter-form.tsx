"use client";

import {useId, useState} from "react";
import {SUPPORT_OTHER_MINIMUM, type SupportFrequency, type SupportPlan} from "@/lib/frontier/support";

/** The amount picked first: a middle option, so neither the smallest nor the largest is pushed. */
const STARTING_DOLLARS = 10;

type Choice = number | "other";

/** A radio button drawn as a chip. A real radio input underneath gives arrow-key movement and screen-reader state. */
function Chip({name, checked, onChange, children}: {name: string; checked: boolean; onChange: () => void; children: React.ReactNode}) {
  return <label className={`flex cursor-pointer items-center justify-center rounded-[var(--radius-control)] px-3 py-3 text-[16px] tabular-nums transition-[background-color,box-shadow,color,translate] duration-150 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--ink)] ${checked
    ? "-translate-y-px bg-[var(--ink)] font-medium text-[var(--canvas)] shadow-[0_10px_22px_-14px_rgba(0,0,0,.55)]"
    : "bg-[var(--surface)] text-[var(--ink)] shadow-[inset_0_0_0_1px_var(--line)] hover:shadow-[inset_0_0_0_1px_var(--muted)]"}`}>
    <input type="radio" name={name} checked={checked} onChange={onChange} className="sr-only"/>
    {children}
  </label>;
}

/** How often, then how much, then on to Stripe. Nothing is typed or kept here: the button opens the matching Stripe
 *  Payment Link, where the payer enters their details. The plans and links come from the server. */
export function SupporterForm({plans}: {plans: SupportPlan[]}) {
  const id = useId();
  const [frequency, setFrequency] = useState<SupportFrequency>(plans[0]?.frequency ?? "one-time");
  const [choice, setChoice] = useState<Choice>(STARTING_DOLLARS);
  const plan = plans.find((item) => item.frequency === frequency) ?? plans[0];
  if (!plan) return null;

  const monthly = plan.frequency === "monthly";
  // Monthly has no "Other": switching to it from Other lands on the starting amount.
  const picked: Choice = choice === "other" && !plan.other ? STARTING_DOLLARS : choice;
  const href = picked === "other" ? plan.other : plan.amounts.find((amount) => amount.dollars === picked)?.href ?? plan.amounts[0]?.href;
  const summary = picked === "other" ? "Choose your amount on Stripe" : `$${picked}${monthly ? " a month" : " once"}`;

  return <div className="space-y-6">
    <fieldset>
      <legend className="eyebrow mb-3">How often</legend>
      <div className="grid grid-cols-2 gap-2">
        {plans.map((item) => <Chip key={item.frequency} name={`${id}-frequency`} checked={item.frequency === plan.frequency}
          onChange={() => setFrequency(item.frequency)}>{item.label}</Chip>)}
      </div>
    </fieldset>

    <fieldset>
      <legend className="eyebrow mb-3">Amount (US dollars)</legend>
      <div className="grid grid-cols-3 gap-2">
        {plan.amounts.map((amount) => <Chip key={amount.dollars} name={`${id}-amount`} checked={picked === amount.dollars}
          onChange={() => setChoice(amount.dollars)}>${amount.dollars}</Chip>)}
        {plan.other && <Chip name={`${id}-amount`} checked={picked === "other"} onChange={() => setChoice("other")}>Other</Chip>}
      </div>
      <p className="meta mt-3">{monthly
        ? "Charged on the same day each month until you cancel. For a different amount, choose One-time and Other."
        : `Other lets you enter any amount from $${SUPPORT_OTHER_MINIMUM} on Stripe's page.`}</p>
    </fieldset>

    {/* One button that names the choice, so the last step reads as exactly what will happen. */}
    <div className="border-t border-[var(--hairline)] pt-6">
      {href && <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`Continue to Stripe: ${summary} (opens in a new tab)`}
        className="no-ext flex w-full items-center justify-between gap-3 rounded-full bg-[var(--ink)] py-2 pl-6 pr-2 text-[16px] font-medium text-[var(--canvas)] !no-underline transition-opacity hover:opacity-90">
        <span>Continue<span className="text-[color-mix(in_srgb,var(--canvas)_65%,transparent)]"> · {summary}</span></span>
        <span aria-hidden className="grid size-10 place-items-center rounded-full bg-[var(--canvas)] text-[var(--ink)]">
          <svg viewBox="0 0 16 16" width="13" height="13"><path d="M5 11 11 5M6 5h5v5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </span>
      </a>}
      <p className="meta mt-3 text-center">Secure checkout on Stripe, in a new tab. Nothing is charged until you confirm there.</p>
    </div>
  </div>;
}
