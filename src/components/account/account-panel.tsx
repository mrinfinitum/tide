"use client";

import {useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode} from "react";
import {callAccount, passkey, passkeysSupported, type ApiResult, type Replaced} from "./account-api";
import {ReplacedNotice} from "./replaced-notice";

export type AccountView = {
  passkeys: {id: string; createdAt: string; lastUsedAt: string | null}[];
  emailLinked: boolean;
  kept: {label: string; at: string}[];
  /** A passkey or email confirmation in the last few minutes, so the account can be deleted now. */
  confirmed: boolean;
};

const subscribeNever = () => () => {};
const INPUT = "w-full rounded-full border hairline bg-[var(--raised)] px-4 py-2 text-[14px] outline-none placeholder:text-muted focus:border-[var(--ink)]";
const date = (iso: string) => new Date(iso).toLocaleDateString("en-GB", {day: "numeric", month: "short", year: "numeric"});

function Section({title, children}: {title: string; children: ReactNode}) {
  return <section className="card px-6 py-7 md:px-10 md:py-8">
    <h2 className="display text-[clamp(1.3rem,2vw,1.7rem)]">{title}</h2>
    <div className="mt-4 text-[14px] leading-6">{children}</div>
  </section>;
}

function Message({result}: {result: ApiResult | null}) {
  if (!result) return null;
  return <p role={result.ok ? "status" : "alert"} className={`mt-3 text-[13px] ${result.ok ? "text-muted" : "text-[var(--danger,#e5484d)]"}`}>
    {result.ok ? result.message ?? "Done." : result.error}
  </p>;
}

function EmailForm({purpose, label, button}: {purpose: "sign-in" | "link" | "confirm"; label: string; button: string}) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ApiResult | null>(null);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setResult(await callAccount("email/start", {email, purpose}));
    setBusy(false);
  };
  return <form onSubmit={(event) => void submit(event)} className="mt-3">
    <label className="meta block" htmlFor={`email-${purpose}`}>{label}</label>
    <div className="mt-2 flex flex-wrap gap-2">
      <input id={`email-${purpose}`} type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className={`${INPUT} min-w-0 flex-1`}/>
      <button type="submit" disabled={busy} className="pill pill-active !py-2 disabled:opacity-60">{busy ? "Sending…" : button}</button>
    </div>
    <Message result={result}/>
  </form>;
}

/** The account page: sign in or create an account when signed out; manage it when signed in. */
export function AccountPanel({view, emailEnabled}: {view: AccountView | null; emailEnabled: boolean}) {
  const supported = useSyncExternalStore(subscribeNever, passkeysSupported, () => true);
  const [busy, setBusy] = useState<string | null>(null);
  const [result, setResult] = useState<{key: string; value: ApiResult} | null>(null);
  const [replaced, setReplaced] = useState<Replaced | null>(null);
  const [clearBrowser, setClearBrowser] = useState(false);
  const [confirmed, setConfirmed] = useState(view?.confirmed ?? false);
  const fileInput = useRef<HTMLInputElement>(null);
  const reload = () => window.location.reload();
  const message = (...keys: string[]) => <Message result={result && keys.includes(result.key) ? result.value : null}/>;

  const run = async (key: string, action: () => Promise<ApiResult>, after?: (done: ApiResult) => void) => {
    setBusy(key);
    setResult(null);
    const done = await action();
    setBusy(null);
    if (!done.ok) { setResult({key, value: done}); return; }
    after?.(done);
  };
  const signedIn = (done: ApiResult) => {
    const left = done.ok && done.replaced && Object.keys(done.replaced).length ? done.replaced : null;
    if (left) setReplaced(left); else reload();
  };

  if (replaced) return <Section title="You're signed in"><ReplacedNotice replaced={replaced} onDone={reload}/></Section>;

  if (!view) return <>
    <Section title="Sign in">
      <p className="text-muted">Signing in is optional. It keeps your home board, watchlist, tracker order and theme the same in every browser you use. Without it, the site works exactly the same and remembers your choices in this browser only.</p>
      {supported ? <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" disabled={busy !== null} onClick={() => void run("sign-in", () => passkey("sign-in"), signedIn)} className="pill pill-active !py-2 disabled:opacity-60">{busy === "sign-in" ? "Waiting for your passkey…" : "Sign in with a passkey"}</button>
        <button type="button" disabled={busy !== null} onClick={() => void run("register", () => passkey("register"), signedIn)} className="pill !py-2 text-muted hover:text-ink disabled:opacity-60">{busy === "register" ? "Creating…" : "Create an account with a passkey"}</button>
      </div> : <p className="mt-4 text-muted">This browser doesn&apos;t support passkeys.{emailEnabled ? " You can sign in by email instead." : ""}</p>}
      {message("sign-in", "register")}
      {emailEnabled && <div className="mt-6 border-t hairline pt-5">
        <EmailForm purpose="sign-in" label="Or get a sign-in link by email. If you have no account yet, the link creates one." button="Email me a link"/>
      </div>}
      <p className="meta mt-6">Already have an account from another device? Sign in first rather than creating a second one. Passkeys need no password; we never see your fingerprint or face. See the <a href="/privacy" className="text-link">privacy page</a> for what is kept.</p>
    </Section>
  </>;

  const importFile = async (file: File) => {
    let body: unknown;
    try { body = JSON.parse(await file.text()); } catch { setResult({key: "import", value: {ok: false, error: "That file isn't valid JSON."}}); return; }
    await run("import", () => callAccount("import", body), reload);
  };

  return <>
    <Section title="What your account keeps">
      {view.kept.length ? <ul className="space-y-1">{view.kept.map((item) => <li key={item.label} className="flex justify-between gap-4"><span>{item.label}</span><span className="meta">saved {date(item.at)}</span></li>)}</ul>
        : <p className="text-muted">Nothing yet. Change your home board, watchlist, tracker order or theme and it is saved here as well as in this browser.</p>}
      <p className="meta mt-4">Analytics consent is never saved to your account: each browser asks for itself.</p>
    </Section>

    <Section title="Ways to sign in">
      <p className="eyebrow">Passkeys</p>
      {view.passkeys.length ? <ul className="mt-2 space-y-1">{view.passkeys.map((key) => <li key={key.id} className="flex flex-wrap justify-between gap-x-4"><span className="mono text-[12px]">…{key.id}</span><span className="meta">added {date(key.createdAt)}{key.lastUsedAt ? ` · last used ${date(key.lastUsedAt)}` : ""}</span></li>)}</ul>
        : <p className="mt-2 text-muted">No passkey yet.</p>}
      {supported && <button type="button" disabled={busy !== null} onClick={() => void run("add", () => passkey("add"), reload)} className="pill mt-3 !py-1.5 text-muted hover:text-ink disabled:opacity-60">{busy === "add" ? "Waiting…" : "Add a passkey on this device"}</button>}
      {message("add")}
      {emailEnabled && <div className="mt-6 border-t hairline pt-5">
        <p className="eyebrow">Email</p>
        <p className="mt-2 text-muted">{view.emailLinked ? "An email address is linked. We keep only a one-way hash of it, so we can't show it or write to you unprompted." : "No email address is linked."}</p>
        <EmailForm purpose="link" label={view.emailLinked ? "Replace it with another address" : "Add an address so you can sign in by email"} button="Send confirmation"/>
      </div>}
    </Section>

    <Section title="Your data">
      <div className="flex flex-wrap gap-2">
        <a href="/api/account/export" className="pill !py-1.5">Download my data (JSON)</a>
        <button type="button" onClick={() => fileInput.current?.click()} className="pill !py-1.5 text-muted hover:text-ink">Restore preferences from a download</button>
        <input ref={fileInput} type="file" accept="application/json,.json" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (file) void importFile(file); event.target.value = ""; }}/>
      </div>
      {message("import")}
    </Section>

    <Section title="Sign out">
      <label className="flex items-center gap-2 text-muted"><input type="checkbox" checked={clearBrowser} onChange={(event) => setClearBrowser(event.target.checked)}/> Also clear this browser&apos;s settings (for a shared computer)</label>
      <button type="button" disabled={busy !== null} onClick={() => void run("signout", () => callAccount("signout", {clearBrowser}), reload)} className="pill mt-3 !py-1.5 disabled:opacity-60">Sign out</button>
      {message("signout")}
    </Section>

    <Section title="Delete your account">
      <p className="text-muted">Deletes your account, its passkeys, its email hash and its saved preferences straight away. This browser keeps its own settings. You can&apos;t undo it.</p>
      {!confirmed ? <div className="mt-4">
        <p className="meta">First, confirm it&apos;s you.</p>
        {view.passkeys.length > 0 && supported && <button type="button" disabled={busy !== null} onClick={() => void run("confirm", () => passkey("confirm"), () => setConfirmed(true))} className="pill mt-2 !py-1.5 disabled:opacity-60">{busy === "confirm" ? "Waiting…" : "Confirm with a passkey"}</button>}
        {emailEnabled && view.emailLinked && <EmailForm purpose="confirm" label="Or confirm by email: enter the linked address, then open the link in this browser and come back here." button="Send confirmation"/>}
      </div> : <button type="button" disabled={busy !== null} onClick={() => void run("delete", () => callAccount("delete"), reload)} className="pill mt-4 !py-1.5 !bg-[var(--danger,#e5484d)] !text-white disabled:opacity-60">Delete my account now</button>}
      {message("confirm", "delete")}
    </Section>
  </>;
}
