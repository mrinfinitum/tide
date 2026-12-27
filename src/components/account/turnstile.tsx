"use client";

// The browser half of the Cloudflare Turnstile bot check (server half: src/lib/account/turnstile.ts). The page
// passes the public site key down; with no key the hook reports itself ready and renders nothing, so forms work
// exactly as before. Tokens are single-use: call reset() after each submission.

import {createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode} from "react";

type TurnstileApi = {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
};
declare global { interface Window { turnstile?: TurnstileApi } }

const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let loading: Promise<TurnstileApi> | null = null;

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => window.turnstile ? resolve(window.turnstile) : reject(new Error("Turnstile did not start"));
    script.onerror = () => { loading = null; reject(new Error("Turnstile could not load")); };
    document.head.appendChild(script);
  });
  return loading;
}

const SiteKey = createContext<string | null>(null);

export function TurnstileProvider({siteKey, children}: {siteKey: string | null; children: ReactNode}) {
  return <SiteKey.Provider value={siteKey}>{children}</SiteKey.Provider>;
}

export type TurnstileState = {
  /** True when there is no check to pass, or a token is waiting to be sent. */
  ready: boolean;
  /** The widget could not load or Cloudflare reported an error. */
  failed: boolean;
  /** Fields to add to the request body. */
  fields: () => {turnstileToken?: string};
  /** Discards the used token and asks for a fresh one. */
  reset: () => void;
  /** Where the widget draws itself; null when the check is off. Cloudflare shows it only if it needs a click. */
  widget: ReactNode;
};

export function useTurnstile(action: "signup" | "signin" | "email" | "newsletter", enabled = true): TurnstileState {
  const contextKey = useContext(SiteKey);
  const siteKey = enabled ? contextKey : null;
  const box = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const element = box.current;
    if (!siteKey || !element) return;
    let cancelled = false;
    loadTurnstile().then((api) => {
      if (cancelled) return;
      widgetId.current = api.render(element, {
        sitekey: siteKey, action, theme: "auto", appearance: "interaction-only", "refresh-expired": "auto",
        callback: (value: string) => { setToken(value); setFailed(false); },
        "expired-callback": () => setToken(null),
        "error-callback": () => { setToken(null); setFailed(true); },
      });
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => {
      cancelled = true;
      if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current);
      widgetId.current = null;
      setToken(null);
    };
  }, [siteKey, action]);

  const reset = useCallback(() => {
    setToken(null);
    if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current);
  }, []);
  const fields = useCallback(() => token ? {turnstileToken: token} : {}, [token]);

  return {
    ready: !siteKey || token !== null,
    failed: Boolean(siteKey) && failed,
    fields,
    reset,
    widget: siteKey ? <div ref={box} className="flex justify-center [&:empty]:hidden"/> : null,
  };
}

export function TurnstileTrouble({state}: {state: TurnstileState}) {
  if (!state.failed) return null;
  return <p role="alert" className="mt-2 text-[13px] text-[var(--danger,#e5484d)]">The check that you&apos;re not a bot couldn&apos;t finish. Allow challenges.cloudflare.com if a blocker is on, then reload the page.</p>;
}
