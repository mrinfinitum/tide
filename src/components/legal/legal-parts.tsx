import Link from "next/link";
import type {ReactNode} from "react";
import {LEGAL_LINKS} from "@/lib/frontier/legal";

/** One titled section of a legal page. */
export function LegalBlock({title, id, children}: {title: string; id?: string; children: ReactNode}) {
  return <section id={id} className="card scroll-mt-24 px-6 py-8 md:px-12 md:py-10">
    <h2 className="display text-[clamp(1.4rem,2.2vw,1.9rem)]">{title}</h2>
    <div className="mt-4 max-w-3xl space-y-3 text-[15px] leading-7 text-muted [&_a]:text-link [&_a]:text-ink [&_strong]:text-ink [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">{children}</div>
  </section>;
}

/**
 * How to reach the site about privacy, terms or copyright. The address comes from PRIVACY_CONTACT_EMAIL (set in
 * the host's environment, never in code); until it is set, the accounts on the Links page are the way to write.
 */
export function ContactLine({purpose}: {purpose: string}) {
  const email = process.env.PRIVACY_CONTACT_EMAIL;
  return email
    ? <p>{purpose}: email <a href={`mailto:${email}`}>{email}</a>.</p>
    : <p>{purpose}: send a message to one of the accounts on the <Link href="/links">Links page</Link>.</p>;
}

/** The other legal pages, at the foot of each one. */
export function LegalSiblings({current}: {current: string}) {
  return <nav aria-label="Legal pages" className="card flex flex-wrap gap-2 px-6 py-5 md:px-12">
    {LEGAL_LINKS.filter((link) => link.href !== current).map((link) => <Link key={link.href} href={link.href} className="pill">{link.label}</Link>)}
  </nav>;
}
