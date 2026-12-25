"use client";

import {useEffect, useState} from "react";
import {CONSENT_COOKIE, CONSENT_MAX_AGE, GTM_INIT, GTM_SRC, type Consent} from "@/lib/frontier/consent";

const OPEN_EVENT = "fd:consent-open";

function writeConsent(value: Consent) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${CONSENT_COOKIE}=${value}; Path=/; Max-Age=${CONSENT_MAX_AGE}; SameSite=Lax${secure}`;
}

function loadAnalytics() {
  if (document.getElementById("gtm")) return;
  const init = document.createElement("script");
  init.id = "gtm-init";
  init.text = GTM_INIT;
  document.head.appendChild(init);
  const tag = document.createElement("script");
  tag.id = "gtm";
  tag.async = true;
  tag.src = GTM_SRC;
  document.head.appendChild(tag);
}

/** Remove Google Analytics cookies after consent is withdrawn (they are set on the site's registrable domain). */
function clearAnalyticsCookies() {
  const host = window.location.hostname;
  const domains = ["", host, `.${host}`, `.${host.split(".").slice(-2).join(".")}`];
  for (const name of document.cookie.split("; ").map((part) => part.split("=")[0]).filter((name) => name === "_ga" || name.startsWith("_ga_") || name === "_gid")) {
    for (const domain of domains) document.cookie = `${name}=; Path=/; Max-Age=0${domain ? `; Domain=${domain}` : ""}`;
  }
}

/**
 * The analytics consent banner. Shown until a visitor chooses; "Cookie settings" in the footer reopens it.
 * Both choices are equally easy, and nothing loads before Accept.
 */
export function ConsentBanner({initial, analytics}: {initial: Consent | null; analytics: boolean}) {
  const [choice, setChoice] = useState<Consent | null>(initial);
  const [open, setOpen] = useState(initial === null);

  useEffect(() => {
    const reopen = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, reopen);
    return () => window.removeEventListener(OPEN_EVENT, reopen);
  }, []);

  const decide = (value: Consent) => {
    writeConsent(value);
    setOpen(false);
    if (value === "granted" && analytics) loadAnalytics();
    if (value === "denied" && choice === "granted") {
      clearAnalyticsCookies();
      window.location.reload(); // unload the analytics scripts already running on this page
    }
    setChoice(value);
  };

  if (!open) return null;
  return <section role="region" aria-labelledby="consent-title" className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl rounded-[18px] border hairline bg-[var(--surface)] p-5 shadow-2xl md:bottom-5">
    <h2 id="consent-title" className="text-[15px] font-medium">Can we count your visit?</h2>
    <p className="mt-1.5 text-[13px] leading-5 text-muted">We use Google Analytics to see which pages are read. It sets cookies and sends your visit to Google, so it only runs if you accept. The site works the same either way.{choice ? ` Current choice: ${choice === "granted" ? "accepted" : "declined"}.` : ""}</p>
    <div className="mt-4 flex flex-wrap gap-2">
      <button type="button" onClick={() => decide("denied")} className="pill pill-active cursor-pointer">Decline</button>
      <button type="button" onClick={() => decide("granted")} className="pill pill-active cursor-pointer">Accept analytics</button>
    </div>
  </section>;
}

/** Footer link that reopens the banner. */
export function CookieSettingsButton() {
  return <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))} className="inline-block cursor-pointer py-1 text-[13px] text-muted hover:text-ink">Cookie settings</button>;
}
