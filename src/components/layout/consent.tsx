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
export function ConsentBanner({initial, analytics, gpc: gpcHeader = false}: {initial: Consent | null; analytics: boolean; gpc?: boolean}) {
  const [choice, setChoice] = useState<Consent | null>(initial);
  const [open, setOpen] = useState(initial === null && !gpcHeader);
  // Global Privacy Control, from the request header or the browser itself: analytics stay off and the banner only
  // explains why. Nothing is written, so turning the browser setting off brings the usual choice back.
  const [gpc, setGpc] = useState(gpcHeader);

  useEffect(() => {
    if (!gpcHeader && (navigator as Navigator & {globalPrivacyControl?: boolean}).globalPrivacyControl === true) {
      setGpc(true); // eslint-disable-line react-hooks/set-state-in-effect -- the browser signal exists only on the client
      setOpen(false);
    }
  }, [gpcHeader]);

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
  if (gpc) return <section role="region" aria-labelledby="consent-title" className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl rounded-[18px] border hairline bg-[var(--surface)] p-5 shadow-2xl md:bottom-5">
    <h2 id="consent-title" className="text-[15px] font-medium">Analytics are off</h2>
    <p className="mt-1.5 text-[13px] leading-5 text-muted">Your browser sends Global Privacy Control, a request not to sell or share your data, so Google Analytics does not run here and no analytics cookie is set. To change this, turn the setting off in your browser. <a href="/do-not-sell" className="text-link text-ink">How we handle it</a>.</p>
    <div className="mt-4 flex flex-wrap gap-2"><button type="button" onClick={() => setOpen(false)} className="pill pill-active cursor-pointer">Close</button></div>
  </section>;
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
  return <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))} className="inline-block cursor-pointer py-1 text-[12px] text-muted hover:text-ink">Cookie settings</button>;
}

/**
 * The opt-out on the Do Not Sell or Share page: one press declines analytics (the only sharing the site does) and
 * removes any analytics cookies. With Global Privacy Control on, it says so instead, because that already applies.
 */
export function OptOutControl({initial, gpc: gpcHeader}: {initial: Consent | null; gpc: boolean}) {
  const [choice, setChoice] = useState<Consent | null>(initial);
  const [gpc, setGpc] = useState(gpcHeader);
  useEffect(() => {
    if ((navigator as Navigator & {globalPrivacyControl?: boolean}).globalPrivacyControl === true) setGpc(true); // eslint-disable-line react-hooks/set-state-in-effect -- the browser signal exists only on the client
  }, []);

  if (gpc) return <p role="status" className="rounded-[14px] border hairline px-4 py-3 text-ink">Your browser is sending Global Privacy Control, so you are already opted out: analytics don&apos;t run for you here.</p>;
  if (choice === "denied") return <p role="status" className="rounded-[14px] border hairline px-4 py-3 text-ink">You are opted out. Analytics don&apos;t run for you, and no analytics cookie is set in this browser.</p>;
  const optOut = () => {
    const wasOn = choice === "granted";
    writeConsent("denied");
    setChoice("denied");
    if (wasOn) {
      clearAnalyticsCookies();
      window.location.reload(); // unload the analytics scripts already running on this page
    }
  };
  return <div className="flex flex-wrap items-center gap-3">
    <button type="button" onClick={optOut} className="pill pill-active cursor-pointer">Opt out of sale or sharing</button>
    <span className="text-[13px]">{choice === "granted" ? "Right now you have accepted analytics." : "You haven't chosen yet, so analytics aren't running."}</span>
  </div>;
}
