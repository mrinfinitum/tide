import type {Metadata} from "next";
import {notFound} from "next/navigation";
import {AppShell} from "@/components/layout/app-shell";
import {NewsletterAction} from "@/components/newsletter/newsletter-action";
import {newsletterEnabled} from "@/lib/newsletter/config";

export const metadata:Metadata={title:"Confirm your newsletter sign-up",robots:{index:false,follow:false},referrer:"no-referrer"};
export const dynamic="force-dynamic";

export default function NewsletterConfirmPage(){
  if(!newsletterEnabled())notFound();
  return <AppShell active="newsletter">
    <section className="card px-6 py-10 md:px-12 md:py-12">
      <p className="eyebrow">Newsletter</p>
      <h1 className="display mt-3 text-[clamp(1.8rem,3vw,2.5rem)]">One more step</h1>
      <p className="mt-4 max-w-xl text-[14px] leading-6 text-muted">Press the button to start getting The Frontier Brief, the free weekly email. You can unsubscribe from any issue with one click.</p>
      <div className="mt-5 max-w-xl text-[14px] leading-6"><NewsletterAction kind="confirm"/></div>
    </section>
  </AppShell>;
}
