"use client";

import Link from "next/link";
import {useSyncExternalStore} from "react";
import {signedInHint} from "@/lib/account/sync-client";

const subscribeNever = () => () => {};

/** Top-right account icon beside the theme switch. Reads only the signed-in hint cookie, never the session. */
export function AccountButton() {
  const signedIn = useSyncExternalStore(subscribeNever, signedInHint, () => false);
  const label = signedIn ? "Your account" : "Sign in (optional)";
  return <Link href="/account" aria-label={label} title={label} className="pill-group relative h-9 w-11 !justify-center !p-0 text-muted hover:text-ink">
    <span className="flex items-center justify-center !p-0"><svg aria-hidden="true" viewBox="0 0 24 24" className={`h-[18px] w-[18px] stroke-current ${signedIn ? "fill-current" : "fill-none"}`} strokeWidth="1.8" strokeLinecap="round">
      <circle cx="12" cy="8.2" r="3.6"/>
      <path d="M4.8 20c.9-3.6 3.8-5.6 7.2-5.6s6.3 2 7.2 5.6"/>
    </svg></span>
    {signedIn && <span aria-hidden className="absolute right-2 top-1.5 size-2 !rounded-full !p-0 bg-verified ring-2 ring-[var(--chip)]"/>}
  </Link>;
}
