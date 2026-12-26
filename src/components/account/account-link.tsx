"use client";

import Link from "next/link";
import {useSyncExternalStore} from "react";
import {signedInHint} from "@/lib/account/sync-client";

const subscribeNever = () => () => {};

/** Footer link to the optional account page. Reads only the signed-in hint cookie, never the session. */
export function AccountLink() {
  const signedIn = useSyncExternalStore(subscribeNever, signedInHint, () => false);
  return <Link href="/account" className="hover:text-ink">{signedIn ? "Your account" : "Sign in (optional)"}</Link>;
}
