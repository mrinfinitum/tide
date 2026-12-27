"use client";

import {useId, useState} from "react";
import {SUPPORT_OTHER_MINIMUM, type SupportFrequency, type SupportPlan} from "@/lib/frontier/support";

/** The amount picked first: a middle option, so neither the smallest nor the largest is pushed. */
const STARTING_DOLLARS = 10;

type Choice = number | "other";

/** A radio button drawn as a chip. A real radio input underneath gives arrow-key movement and screen-reader state. */
function Chip({name, checked, onChange, children}: {name: string; checked: boolean; onChange: () => void; children: React.ReactNode}) {
  return <label className={`flex cursor-pointer items-center justify-center rounded-[var(--radius-control)] px-3 py-2.5 text-[15px] tabular-nums transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--ink)] ${checked
    ? "bg-[var(--ink)] font-medium text-[var(--canvas)]"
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

  return <div className="space-y-7">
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

    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--hairline)] pt-6">
      <p className="text-[15px]"><span className="meta block">You&apos;ve chosen</span>{summary}</p>
      {href && <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`Continue to Stripe: ${summary} (opens in a new tab)`}
        className="pill pill-active !px-5 !py-2.5 text-[15px] font-medium !no-underline">Continue to Stripe</a>}
    </div>
  </div>;
}
