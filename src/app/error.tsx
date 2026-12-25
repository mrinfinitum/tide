"use client";

import Link from "next/link";
import {useEffect} from "react";
import {AppShell} from "@/components/layout/app-shell";

// Shown when a page fails to render. It says so plainly and never fills in numbers in place of the page.
export default function PageError({error, retry}: {error: Error & {digest?: string}; retry: () => void}) {
  useEffect(() => { console.error(error); }, [error]);
  return <AppShell active="">
    <section className="card px-6 py-16 text-center md:px-12 md:py-24">
      <p className="eyebrow">Something broke</p>
      <h1 className="display mt-5 text-[clamp(2.4rem,5.6vw,4.75rem)] leading-[.98]">This page failed to load.</h1>
      <p className="mx-auto mt-5 max-w-md text-[15px] leading-7 text-muted">Nothing is shown in its place: no data on this site is estimated to cover for a failure. Try again, or come back in a few minutes.</p>
      {error.digest && <p className="mono mt-4 text-[11px] text-muted">Reference {error.digest}</p>}
      <div className="mt-8 flex flex-wrap justify-center gap-2 text-[13px]">
        <button type="button" onClick={() => retry()} className="pill pill-active cursor-pointer">Try again</button>
        <Link href="/" className="pill">Back to the observatory</Link>
      </div>
    </section>
  </AppShell>;
}
