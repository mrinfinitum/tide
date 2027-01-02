import type {Metadata} from "next";
import Link from "next/link";
import {socialHref} from "@/lib/social/config";

export const metadata:Metadata={title:{default:"Social review",template:"%s · Social review"},robots:{index:false,follow:false}};

// The post-approval app's own frame: no site navigation, since this host serves only the review pages.
export default async function SocialLayout({children}:LayoutProps<"/social">){
  return <div className="mx-auto min-h-screen max-w-[1200px] px-4 pb-16 md:px-8">
    <header className="flex items-baseline justify-between gap-4 border-b border-[var(--line)] py-4">
      <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
        <Link href={await socialHref("/")} className="text-[15px] font-medium">Frontier Drift · Social review</Link>
        <nav className="flex gap-4 text-sm" aria-label="Sections">
          <Link href={await socialHref("/")} className="text-link">Queue</Link>
          <Link href={await socialHref("/posted")} className="text-link">Live posts</Link>
          <Link href={await socialHref("/meta")} className="text-link">Live on Meta</Link>
          <Link href={await socialHref("/x")} className="text-link">Live on X</Link>
        </nav>
      </div>
      <span className="meta hidden sm:inline">Only what you schedule or post here goes out. Everything else is posted by hand.</span>
    </header>
    <main className="pt-6">{children}</main>
  </div>;
}
