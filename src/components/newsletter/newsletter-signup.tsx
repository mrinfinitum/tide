"use client";

import {useState, type FormEvent} from "react";
import {TurnstileProvider, TurnstileTrouble, useTurnstile} from "@/components/account/turnstile";
import {NEWSLETTER_CONSENT, NEWSLETTER_HEADING} from "@/lib/newsletter/messages";

// The newsletter box in every page's footer. Nobody is added until they press the link in the confirmation email.
// The bot check (when its keys are set) loads only once someone starts typing an address, so pages that are just
// read never contact Cloudflare. The hidden "website" field is a honeypot for bots.

function SignupForm({inverse = false, id = "newsletter-email"}: {inverse?: boolean; id?: string}) {
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [started, setStarted] = useState(false);
  const [state, setState] = useState<{busy: boolean; message: string | null; error: boolean; done: boolean}>({busy: false, message: null, error: false, done: false});
  const human = useTurnstile("newsletter", started);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (state.busy) return;
    if (!human.ready) { setState({busy: false, message: "One moment: finishing the check that you're not a bot.", error: false, done: false}); return; }
    setState({busy: true, message: null, error: false, done: false});
    try {
      const response = await fetch("/api/newsletter/subscribe", {method: "POST", headers: {"content-type": "application/json"}, body: JSON.stringify({email, website, ...human.fields()})});
      const body = await response.json().catch(() => ({})) as {message?: string; error?: string};
      setState({busy: false, message: body.message ?? body.error ?? "Something went wrong. Please try again.", error: !response.ok, done: response.ok});
      if (response.ok) setEmail("");
    } catch {
      setState({busy: false, message: "We couldn't reach the site. Check your connection and try again.", error: true, done: false});
    } finally {
      human.reset();
    }
  };

  return <form onSubmit={submit} className="grid gap-2">
    <div className="flex flex-wrap gap-2">
      <label htmlFor={id} className="sr-only">Email address</label>
      <input id={id} type="email" name="email" required autoComplete="email" inputMode="email" maxLength={320}
        placeholder="you@example.com" value={email}
        onChange={(event) => { setEmail(event.target.value); setStarted(true); }} onFocus={() => setStarted(true)}
        className={inverse
          ? "min-w-0 flex-1 basis-56 rounded-full bg-white/[.07] px-4 py-2.5 text-[15px] text-white ring-1 ring-white/15 outline-none placeholder:text-white/50 focus:ring-white/60"
          : "min-w-0 flex-1 basis-56 rounded-full bg-[var(--surface)] px-4 py-2 text-[14px] text-ink shadow-[inset_0_0_0_1px_var(--line)] outline-none placeholder:text-muted focus-visible:shadow-[inset_0_0_0_2px_var(--ink)]"}/>
      <button type="submit" disabled={state.busy} className="pill pill-active cursor-pointer disabled:cursor-wait disabled:opacity-60">{state.busy ? "Sending…" : "Subscribe"}</button>
    </div>
    <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
      <label>Website <input type="text" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)}/></label>
    </div>
    {human.widget}
    <TurnstileTrouble state={human}/>
    {state.message && <p role={state.error ? "alert" : "status"} className={`text-[13px] ${state.error ? (inverse ? "!text-[#ff8a9a]" : "text-rust") : (inverse ? "text-white" : "text-ink")}`}>{state.message}</p>}
  </form>;
}

export function NewsletterSignup({turnstileSiteKey}: {turnstileSiteKey: string | null}) {
  return <section aria-labelledby="newsletter-heading" className="relative grid gap-4 border-b hairline pb-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:items-center md:gap-10">
    <div>
      <h2 id="newsletter-heading" className="text-[17px] tracking-[-.01em] text-ink">{NEWSLETTER_HEADING}</h2>
      <p className="mt-1.5 max-w-md text-[13px] leading-6 text-muted">{NEWSLETTER_CONSENT} <a href="/privacy#newsletter" className="underline underline-offset-2 hover:text-ink">How we keep your address</a>.</p>
    </div>
    <TurnstileProvider siteKey={turnstileSiteKey}><SignupForm/></TurnstileProvider>
  </section>;
}

/** The form alone, for the Frontier Brief page: `inverse` styles it for a dark header panel. Same endpoint, same bot
 *  check and the same confirmation email as the footer box. */
export function NewsletterForm({turnstileSiteKey, inverse = false, id}: {turnstileSiteKey: string | null; inverse?: boolean; id: string}) {
  return <TurnstileProvider siteKey={turnstileSiteKey}><SignupForm inverse={inverse} id={id}/></TurnstileProvider>;
}
