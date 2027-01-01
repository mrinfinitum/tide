import type {Metadata} from "next";
import Link from "next/link";
import {socialHref} from "@/lib/social/config";

export const metadata:Metadata={title:{default:"Social review",template:"%s · Social review"},robots:{index:false,follow:false}};

// The post-approval app's own frame: no site navigation, since this host serves only the review pages.
export default async function SocialLayout({children}:LayoutProps<"/social">){
  return <div className="mx-auto min-h-screen max-w-[1200px] px-4 pb-16 md:px-8">
    <header className="flex items-baseline justify-between gap-4 border-b border-[var(--line)] py-4">
      <Link href={await socialHref("/")} className="text-[15px] font-medium">Frontier Drift · Social review</Link>
      <span className="meta">Nothing here posts anywhere. Accepted posts are published by hand.</span>
    </header>
    <main className="pt-6">{children}</main>
  </div>;
}
