"use client";

import {useId, useState} from "react";
import {SUPPORT_OTHER_MINIMUM, type SupportFrequency, type SupportPlan} from "@/lib/frontier/support";

/** One external link to a Stripe checkout page. The site-wide new-tab icon marks it as leaving the site. */
function Amount({href, label, spoken}: {href: string; label: string; spoken: string}) {
  return <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`${spoken} (opens Stripe checkout in a new tab)`}
    className="pill justify-center !gap-0 !py-2.5 text-[15px] font-medium tabular-nums !no-underline">
    {label}
  </a>;
}

/** One-time or monthly, then an amount. The plans and their links come from the server; this only switches which
 *  set is shown. Without JavaScript the one-time amounts still work. */
export function SupportChooser({plans}: {plans: SupportPlan[]}) {
  const id = useId();
  const [frequency, setFrequency] = useState<SupportFrequency>(plans[0]?.frequency ?? "one-time");
  const plan = plans.find((item) => item.frequency === frequency) ?? plans[0];
  if (!plan) return null;
  const monthly = plan.frequency === "monthly";

  return <div className="space-y-4 pt-2">
    <div role="tablist" aria-label="How often" className="pill-group !grid w-full max-w-[320px] grid-cols-2 text-center">
      {plans.map((item) => {
        const on = item.frequency === plan.frequency;
        return <button key={item.frequency} id={`${id}-${item.frequency}`} type="button" role="tab" aria-selected={on}
          aria-controls={`${id}-panel`} aria-current={on ? "true" : undefined} onClick={() => setFrequency(item.frequency)}>{item.label}</button>;
      })}
    </div>
    <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-${plan.frequency}`} className="space-y-3">
      <div className="grid max-w-[520px] grid-cols-3 gap-2 sm:grid-cols-6">
        {plan.amounts.map((amount) => <Amount key={amount.href} href={amount.href}
          label={`$${amount.dollars}`} spoken={monthly ? `Give $${amount.dollars} a month` : `Give $${amount.dollars} once`}/>)}
        {plan.other && <Amount href={plan.other} label="Other" spoken="Give another amount once"/>}
      </div>
      <p className="meta">{monthly
        ? "Charged on the same day each month, in US dollars, until you cancel. For a different amount, give once with Other."
        : `Charged once, in US dollars. Other lets you type any amount from $${SUPPORT_OTHER_MINIMUM} on Stripe's page.`}</p>
    </div>
  </div>;
}
