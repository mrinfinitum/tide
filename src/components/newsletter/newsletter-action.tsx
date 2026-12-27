"use client";

import {useEffect, useRef, useState} from "react";

// The button on the confirmation and unsubscribe pages. The token comes from the link (the fragment for
// confirming, the query for unsubscribing) and is sent only when the button is pressed, so a mail scanner that
// opens the link changes nothing.

type Kind = "confirm" | "unsubscribe";

const COPY: Record<Kind, {button: string; busy: string; missing: string}> = {
  confirm: {button: "Confirm my subscription", busy: "Confirming…", missing: "This link isn't complete. Open it again from the email."},
  unsubscribe: {button: "Unsubscribe", busy: "Unsubscribing…", missing: "This unsubscribe link isn't complete. Open it again from the email."},
};

function readToken(kind: Kind): string | null {
  if (kind === "confirm") return new URLSearchParams(window.location.hash.slice(1)).get("t");
  return new URLSearchParams(window.location.search).get("t");
}

export function NewsletterAction({kind}: {kind: Kind}) {
  const token = useRef<string | null>(null);
  const [state, setState] = useState<{busy: boolean; done: boolean; message: string | null; error: boolean}>({busy: false, done: false, message: null, error: false});
  const copy = COPY[kind];

  useEffect(() => {
    // Keep the first token read: development runs effects twice, and the second run sees the cleaned address.
    const found = readToken(kind);
    if (found) token.current = found;
    // Takes the confirmation token out of the address bar, so it isn't kept in history or shared by accident.
    if (kind === "confirm" && window.location.hash) window.history.replaceState(null, "", window.location.pathname);
  }, [kind]);

  const send = async () => {
    const value = token.current;
    if (!value) { setState({busy: false, done: false, message: copy.missing, error: true}); return; }
    setState({busy: true, done: false, message: null, error: false});
    try {
      const response = kind === "confirm"
        ? await fetch("/api/newsletter/confirm", {method: "POST", headers: {"content-type": "application/json"}, body: JSON.stringify({token: value})})
        : await fetch(`/api/newsletter/unsubscribe?t=${encodeURIComponent(value)}`, {method: "POST"});
      const body = await response.json().catch(() => ({})) as {message?: string; error?: string};
      setState({busy: false, done: response.ok, message: body.message ?? body.error ?? "Something went wrong. Please try again.", error: !response.ok});
    } catch {
      setState({busy: false, done: false, message: "We couldn't reach the site. Check your connection and try again.", error: true});
    }
  };

  return <div className="grid justify-items-start gap-4">
    {!state.done && <button type="button" onClick={send} disabled={state.busy} className="pill pill-active cursor-pointer disabled:cursor-wait disabled:opacity-60">{state.busy ? copy.busy : copy.button}</button>}
    {state.message && <p role={state.error ? "alert" : "status"} className={state.error ? "text-rust" : ""}>{state.message}</p>}
  </div>;
}
