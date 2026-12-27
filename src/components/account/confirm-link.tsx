"use client";

import Link from "next/link";
import {useEffect, useRef, useState} from "react";
import {callAccount, type ApiResult, type Replaced} from "./account-api";
import {ReplacedNotice} from "./replaced-notice";

const DONE: Record<string, string> = {
  "sign-in": "You're signed in.",
  link: "Your email address is linked. You can now sign in with it.",
  confirm: "Confirmed. Go back to your account page to finish deleting the account.",
};

/**
 * The page an emailed link opens. The token sits in the address fragment, which browsers never send to the
 * server, and it is removed from the address bar at once. Nothing happens until the person presses Continue,
 * so email scanners that open links automatically cannot use it up.
 */
export function ConfirmLink() {
  const token = useRef<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ApiResult | null>(null);
  const [replaced, setReplaced] = useState<Replaced | null>(null);

  useEffect(() => {
    // Keep the first token read: development runs effects twice, and the second run sees the cleaned address.
    const found = new URLSearchParams(window.location.hash.slice(1)).get("t");
    if (found) token.current = found;
    if (window.location.hash) window.history.replaceState(null, "", window.location.pathname);
  }, []);

  const go = async () => {
    if (!token.current) { setResult({ok: false, error: "This page needs the whole link from the email. Open the link again, or ask for a new one."}); return; }
    setBusy(true);
    const done = await callAccount("email/verify", {token: token.current});
    setBusy(false);
    if (done.ok) token.current = null;
    if (done.ok && done.replaced && Object.keys(done.replaced).length) { setReplaced(done.replaced); return; }
    // A full load after signing in, so the page picks up the account's settings (theme included). For an account
    // with an authenticator app, the account page then asks for its code.
    if (done.ok && (done.purpose === "sign-in" || done.purpose === "two-step")) { window.location.replace(`${window.location.origin}/account`); return; }
    setResult(done);
  };

  if (replaced) return <ReplacedNotice replaced={replaced} onDone={() => window.location.replace(`${window.location.origin}/account`)}/>;
  if (result?.ok) return <div role="status">
    <p className="text-[15px]">{DONE[result.purpose ?? "sign-in"] ?? "Done."}</p>
    <div className="mt-4 flex flex-wrap gap-2"><Link href="/account" className="pill pill-active !py-1.5">Your account</Link><Link href="/" className="pill !py-1.5">Observatory</Link></div>
  </div>;
  return <div>
    <p className="text-muted">Press Continue to use the link from your email. It works once.</p>
    <button type="button" disabled={busy} onClick={() => void go()} className="pill pill-active mt-4 !py-2 disabled:opacity-60">{busy ? "Checking…" : "Continue"}</button>
    {result && !result.ok && <p role="alert" className="mt-3 text-[13px] text-[var(--danger,#e5484d)]">{result.error} <Link href="/account" className="text-link">Ask for a new link</Link></p>}
  </div>;
}
