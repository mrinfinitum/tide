import type {Metadata} from "next";
import {AppShell} from "@/components/layout/app-shell";
import {NewsletterAction} from "@/components/newsletter/newsletter-action";

export const metadata:Metadata={title:"Unsubscribe from the newsletter",robots:{index:false,follow:false},referrer:"no-referrer"};

// Always available, even with sign-ups closed, so nobody is ever stuck on the list.
export default function NewsletterUnsubscribePage(){
  return <AppShell active="newsletter">
    <section className="card px-6 py-10 md:px-12 md:py-12">
      <p className="eyebrow">Newsletter</p>
      <h1 className="display mt-3 text-[clamp(1.8rem,3vw,2.5rem)]">Unsubscribe</h1>
      <p className="mt-4 max-w-xl text-[14px] leading-6 text-muted">Press the button to stop the Frontier Drift newsletter. We delete your address and keep only a one-way hash, so we never email you again unless you sign up again.</p>
      <div className="mt-5 max-w-xl text-[14px] leading-6"><NewsletterAction kind="unsubscribe"/></div>
    </section>
  </AppShell>;
}
