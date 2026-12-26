import type {Metadata} from "next";
import {notFound} from "next/navigation";
import {ConfirmLink} from "@/components/account/confirm-link";
import {AppShell} from "@/components/layout/app-shell";
import {emailSignInEnabled} from "@/lib/account/config";

export const metadata:Metadata={title:"Continue",robots:{index:false,follow:false},referrer:"no-referrer"};
export const dynamic="force-dynamic";

export default function ConfirmPage(){
  if(!emailSignInEnabled())notFound();
  return <AppShell active="account">
    <section className="card px-6 py-10 md:px-12 md:py-12">
      <p className="eyebrow">Email link</p>
      <h1 className="display mt-3 text-[clamp(1.8rem,3vw,2.5rem)]">One more step</h1>
      <div className="mt-5 max-w-xl text-[14px] leading-6"><ConfirmLink/></div>
    </section>
  </AppShell>;
}
