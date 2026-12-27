"use client";

import {useId, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode} from "react";
import {needsSetup} from "@/lib/account/fields";
import {callAccount, passkey, passkeysSupported, type ApiResult, type Replaced} from "./account-api";
import {ReplacedNotice} from "./replaced-notice";
import {TurnstileProvider, TurnstileTrouble, useTurnstile} from "./turnstile";

export type AccountView = {
  /** The first characters of the account id, for support and the admin page. */
  ref: string;
  createdAt: string | null;
  lastSeenAt: string | null;
  passkeys: {id: string; createdAt: string; lastUsedAt: string | null}[];
  emailLinked: boolean;
  emailVerifiedAt: string | null;
  hasPassword: boolean;
  passwordChangedAt: string | null;
  /** Signed-in browsers, this one included. */
  sessions: number;
  /** Every preference the account can keep, with when it was last saved (null: not saved yet). */
  preferences: {label: string; at: string | null}[];
  /** Signed in or confirmed in the last few minutes, so the account can be deleted or a password set now. */
  confirmed: boolean;
  admin: boolean;
};

const subscribeNever = () => () => {};
const INPUT = "w-full rounded-[var(--radius-control)] border hairline bg-[var(--raised)] px-3.5 py-2.5 text-[15px] outline-none placeholder:text-muted focus:border-[var(--ink)]";
const PRIMARY = "w-full rounded-[var(--radius-control)] bg-[var(--ink)] px-4 py-2.5 text-[15px] font-medium text-[var(--canvas)] transition-opacity hover:opacity-90 disabled:opacity-60";
const SECONDARY = "w-full rounded-[var(--radius-control)] bg-[var(--raised)] px-4 py-2.5 text-[15px] shadow-[inset_0_0_0_1px_var(--line)] hover:shadow-[inset_0_0_0_1px_var(--muted)] disabled:opacity-60";
const PASSWORD_MIN = 10;
const date = (iso: string) => new Date(iso).toLocaleDateString("en-GB", {day: "numeric", month: "short", year: "numeric"});
const dateTime = (iso: string) => new Date(iso).toLocaleString("en-GB", {day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit"});

function Section({title, children}: {title: string; children: ReactNode}) {
  return <section className="card px-6 py-7 md:px-10 md:py-8">
    <h2 className="display text-[clamp(1.3rem,2vw,1.7rem)]">{title}</h2>
    <div className="mt-4 text-[14px] leading-6">{children}</div>
  </section>;
}

function Avatar() {
  return <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-full bg-[var(--raised)] text-muted shadow-[inset_0_0_0_1px_var(--line)] md:size-16">
    <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><circle cx="12" cy="8.5" r="3.5"/><path d="M5 19.5c1.2-3.3 3.9-5 7-5s5.8 1.7 7 5"/></svg>
  </span>;
}

function Badge({tone, children}: {tone: "ok" | "warn"; children: ReactNode}) {
  const color = tone === "ok" ? "text-[var(--verified)] bg-[color-mix(in_srgb,var(--verified)_12%,transparent)] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--verified)_35%,transparent)]"
    : "text-[var(--amber)] bg-[color-mix(in_srgb,var(--amber)_12%,transparent)] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--amber)_35%,transparent)]";
  return <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[12px] leading-5 ${color}`}>{children}</span>;
}

/** A settings card: a titled header, then label and value rows. */
function Panel({id, title, note, danger = false, children}: {id: string; title: string; note?: string; danger?: boolean; children: ReactNode}) {
  return <section id={id} aria-labelledby={`${id}-title`} className="card scroll-mt-24 overflow-hidden">
    <div className="border-b hairline px-5 py-3.5 md:px-6">
      <h2 id={`${id}-title`} className={`text-[15px] font-medium ${danger ? "text-[var(--rust)]" : ""}`}>{title}</h2>
      {note && <p className="meta mt-0.5">{note}</p>}
    </div>
    <div className="divide-y divide-[var(--line)] text-[14px] leading-6">{children}</div>
  </section>;
}

function Row({label, action, children}: {label: string; action?: ReactNode; children: ReactNode}) {
  return <div className="grid gap-x-6 gap-y-1 px-5 py-3.5 sm:grid-cols-[170px_minmax(0,1fr)_auto] sm:items-start md:px-6">
    <p className="text-muted">{label}</p>
    <div className="min-w-0">{children}</div>
    {action && <div className="sm:justify-self-end">{action}</div>}
  </div>;
}

function Toggle({open, onClick, children}: {open: boolean; onClick: () => void; children: ReactNode}) {
  return <button type="button" aria-expanded={open} onClick={onClick} className="pill pill-sm">{open ? "Cancel" : children}</button>;
}

function Message({result}: {result: ApiResult | null}) {
  if (!result) return null;
  return <p role={result.ok ? "status" : "alert"} className={`mt-3 text-[13px] ${result.ok ? "text-muted" : "text-[var(--danger,#e5484d)]"}`}>
    {result.ok ? result.message ?? "Done." : result.error}
  </p>;
}

function Field({label, children, hint, htmlFor}: {label: string; children: ReactNode; hint?: ReactNode; htmlFor: string}) {
  return <div className="space-y-1.5">
    <label htmlFor={htmlFor} className="block text-[13px] font-medium">{label}</label>
    {children}
    {hint && <p className="meta !text-[12px]">{hint}</p>}
  </div>;
}

/** A password box with a show/hide switch. */
function PasswordInput({id, name, value, onChange, autoComplete, minLength}: {id: string; name: string; value: string; onChange: (value: string) => void; autoComplete: "new-password" | "current-password"; minLength?: number}) {
  const [shown, setShown] = useState(false);
  return <div className="relative">
    <input id={id} name={name} type={shown ? "text" : "password"} required autoComplete={autoComplete} minLength={minLength} maxLength={128} value={value} onChange={(event) => onChange(event.target.value)} className={`${INPUT} pr-16`}/>
    <button type="button" onClick={() => setShown(!shown)} aria-pressed={shown} aria-label={shown ? "Hide password" : "Show password"} className="absolute inset-y-0 right-2 my-auto h-7 rounded-[var(--radius-tag)] px-2 text-[12px] text-muted hover:text-ink">{shown ? "Hide" : "Show"}</button>
  </div>;
}

function EmailForm({purpose, label, button}: {purpose: "sign-in" | "link" | "confirm"; label: string; button: string}) {
  const id = useId();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ApiResult | null>(null);
  const human = useTurnstile("email", purpose === "sign-in");
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!human.ready) return;
    setBusy(true);
    setResult(await callAccount("email/start", {email, purpose, ...human.fields()}));
    human.reset();
    setBusy(false);
  };
  return <form onSubmit={(event) => void submit(event)} className="mt-3">
    <label className="meta block" htmlFor={id}>{label}</label>
    <div className="mt-2 flex flex-wrap gap-2">
      <input id={id} type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className={`${INPUT} min-w-0 flex-1`}/>
      <button type="submit" disabled={busy || !human.ready} className="pill pill-active !py-2 disabled:opacity-60">{busy ? "Sending…" : button}</button>
    </div>
    {human.widget}
    <TurnstileTrouble state={human}/>
    <Message result={result}/>
  </form>;
}

/** The signed-out page: a classic create-account / sign-in card. */
function AuthCard({emailEnabled, onSignedIn}: {emailEnabled: boolean; onSignedIn: (done: ApiResult) => void}) {
  const supported = useSyncExternalStore(subscribeNever, passkeysSupported, () => false);
  const id = useId();
  const [mode, setMode] = useState<"create" | "sign-in" | "forgot">("create");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [result, setResult] = useState<ApiResult | null>(null);
  const [verifying, setVerifying] = useState(false);
  const human = useTurnstile(mode === "create" ? "signup" : mode === "sign-in" ? "signin" : "email", !verifying);

  const go = (next: typeof mode) => { setMode(next); setResult(null); };
  const run = async (key: string, action: () => Promise<ApiResult>, after?: (done: ApiResult) => void) => {
    setBusy(key); setResult(null);
    const done = await action();
    human.reset();
    setBusy(null);
    if (!done.ok || !after) { setResult(done); return; }
    after(done);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!human.ready) return;
    const check = human.fields();
    if (mode === "forgot") void run("forgot", () => callAccount("email/start", {email, purpose: "sign-in", ...check}));
    else if (mode === "create") void run("create", () => callAccount("signup/start", {email, password, ...check}), () => setVerifying(true));
    else void run("sign-in", () => callAccount("password/signin", {email, password, ...check}), onSignedIn);
  };

  if (verifying) return <VerifyStep email={email} password={password} onBack={() => { setVerifying(false); setResult(null); }} onSignedIn={onSignedIn}/>;

  const title = mode === "create" ? "Create your account" : mode === "sign-in" ? "Welcome back" : "Reset your password";
  return <section className="card mx-auto w-full max-w-[460px] px-6 py-8 md:px-9 md:py-9">
    {mode !== "forgot" && <div role="tablist" aria-label="Account" className="pill-group mb-7 !grid w-full grid-cols-2 text-center">
      <button type="button" role="tab" aria-selected={mode === "create"} aria-current={mode === "create" ? "page" : undefined} onClick={() => go("create")}>Create account</button>
      <button type="button" role="tab" aria-selected={mode === "sign-in"} aria-current={mode === "sign-in" ? "page" : undefined} onClick={() => go("sign-in")}>Sign in</button>
    </div>}
    <h2 className="display text-[clamp(1.5rem,2.4vw,1.9rem)]">{title}</h2>
    <p className="meta mt-2">{mode === "create" ? "Free and optional. It keeps your home board, trackers, tracker page order and theme the same in every browser."
      : mode === "sign-in" ? "Sign in to bring your saved settings to this browser."
      : "Enter your email address. We'll send a link that signs you in, and then you can choose a new password."}</p>

    <form onSubmit={submit} className="mt-6 space-y-4" noValidate={false}>
      <Field label="Email address" htmlFor={`${id}-email`}>
        <input id={`${id}-email`} name="email" type="email" required autoComplete={mode === "create" ? "email" : "username"} maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className={INPUT}/>
      </Field>
      {mode !== "forgot" && <Field label="Password" htmlFor={`${id}-password`} hint={mode === "create" ? `At least ${PASSWORD_MIN} characters. A short phrase is easy to remember.` : undefined}>
        <PasswordInput id={`${id}-password`} name="password" value={password} onChange={setPassword} autoComplete={mode === "create" ? "new-password" : "current-password"} minLength={mode === "create" ? PASSWORD_MIN : undefined}/>
      </Field>}
      {mode === "sign-in" && emailEnabled && <p className="-mt-1 text-right"><button type="button" onClick={() => go("forgot")} className="text-link text-[13px] text-muted hover:text-ink">Forgot password?</button></p>}
      {human.widget}
      <button type="submit" disabled={busy !== null || !human.ready} className={PRIMARY}>
        {!human.ready && !busy ? "Checking you're not a bot…" : mode === "create" ? (busy ? "Creating your account…" : "Create account") : mode === "sign-in" ? (busy ? "Signing in…" : "Sign in") : (busy ? "Sending…" : "Email me a sign-in link")}
      </button>
      <TurnstileTrouble state={human}/>
      <Message result={result}/>
    </form>

    {mode === "sign-in" && supported && <>
      <div className="my-6 flex items-center gap-3 text-[12px] text-muted"><span className="h-px flex-1 bg-[var(--line)]"/>or<span className="h-px flex-1 bg-[var(--line)]"/></div>
      <button type="button" disabled={busy !== null} onClick={() => void run("passkey", () => passkey("sign-in"), onSignedIn)} className={SECONDARY}>{busy === "passkey" ? "Waiting for your passkey…" : "Sign in with a passkey"}</button>
    </>}

    <p className="meta mt-7 !text-[12px] leading-5">
      {mode === "create" ? <>Already have an account? <button type="button" onClick={() => go("sign-in")} className="text-link text-ink">Sign in</button>. </>
        : mode === "sign-in" ? <>New here? <button type="button" onClick={() => go("create")} className="text-link text-ink">Create an account</button>. </>
        : <><button type="button" onClick={() => go("sign-in")} className="text-link text-ink">Back to sign in</button>. </>}
      We keep your email address only as a one-way hash and your password only as a secure hash, never in readable form. See the <a href="/privacy" className="text-link">privacy page</a>.
    </p>
  </section>;
}

/** Step two of creating an account: the six-digit code from the email, in the same card. */
function VerifyStep({email, password, onBack, onSignedIn}: {email: string; password: string; onBack: () => void; onSignedIn: (done: ApiResult) => void}) {
  const id = useId();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<"verify" | "resend" | null>(null);
  const [result, setResult] = useState<ApiResult | null>(null);
  const human = useTurnstile("signup");
  const verify = async (event: FormEvent) => {
    event.preventDefault();
    setBusy("verify"); setResult(null);
    const done = await callAccount("signup/verify", {email, password, code});
    setBusy(null);
    if (done.ok) onSignedIn(done); else setResult(done);
  };
  const resend = async () => {
    if (!human.ready) return;
    setBusy("resend"); setResult(null);
    const done = await callAccount("signup/start", {email, password, ...human.fields()});
    human.reset();
    setBusy(null);
    setResult(done.ok ? {ok: true, message: "We sent a new code. The newest one works, and so do earlier ones until they expire."} : done);
  };
  return <section className="card mx-auto w-full max-w-[460px] px-6 py-8 md:px-9 md:py-9">
    <p className="eyebrow">Step 2 of 2</p>
    <h2 className="display mt-2 text-[clamp(1.5rem,2.4vw,1.9rem)]">Check your email</h2>
    <p className="meta mt-2">We sent a 6-digit code to <strong className="text-ink">{email}</strong>. Enter it to confirm the address and finish creating your account. It expires in 15 minutes.</p>
    <form onSubmit={(event) => void verify(event)} className="mt-6 space-y-4">
      <Field label="Code" htmlFor={id}>
        <input id={id} name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 \-]*" maxLength={7} required autoFocus value={code} onChange={(event) => setCode(event.target.value)} placeholder="123456" className={`${INPUT} text-center font-mono text-[22px] tracking-[0.4em]`}/>
      </Field>
      <button type="submit" disabled={busy !== null || code.replace(/\D/g, "").length !== 6} className={PRIMARY}>{busy === "verify" ? "Creating your account…" : "Confirm and create account"}</button>
      <Message result={result}/>
    </form>
    <div className="mt-4">{human.widget}<TurnstileTrouble state={human}/></div>
    <p className="meta mt-6 !text-[12px] leading-5">
      No email? Check spam, or <button type="button" disabled={busy !== null || !human.ready} onClick={() => void resend()} className="text-link text-ink disabled:opacity-60">{busy === "resend" ? "sending…" : "send a new code"}</button>. Wrong address? <button type="button" onClick={onBack} className="text-link text-ink">Go back</button>.
    </p>
  </section>;
}

function Step({done, children}: {done: boolean; children: ReactNode}) {
  return <li className="flex items-center gap-2.5">
    <span aria-hidden className={`grid size-5 place-items-center rounded-full text-[11px] ${done ? "bg-verified text-[var(--canvas)]" : "text-muted shadow-[inset_0_0_0_1px_var(--line)]"}`}>{done ? "✓" : ""}</span>
    <span className={done ? "text-muted line-through" : ""}>{children}</span><span className="sr-only">{done ? " (done)" : " (to do)"}</span>
  </li>;
}

/**
 * Shown instead of the profile until the account has a confirmed email address and a password, for accounts
 * made before sign-up asked for both (by passkey or by an emailed link).
 */
function SetupGate({view, emailEnabled}: {view: AccountView; emailEnabled: boolean}) {
  const [busy, setBusy] = useState(false);
  const reload = () => window.location.reload();
  const signOut = async () => { setBusy(true); await callAccount("signout", {clearBrowser: false}); reload(); };
  return <section className="card mx-auto w-full max-w-[460px] px-6 py-8 md:px-9 md:py-9">
    <h2 className="display text-[clamp(1.5rem,2.4vw,1.9rem)]">Finish setting up your account</h2>
    <p className="meta mt-2">Every account needs a confirmed email address and a password, so you can always sign in and recover it.</p>
    <ol className="mt-5 space-y-2 text-[14px]">
      <Step done={view.emailLinked}>Confirm your email address</Step>
      <Step done={view.hasPassword}>Choose a password</Step>
    </ol>
    <div className="mt-6 border-t hairline pt-5">
      {!view.emailLinked ? (emailEnabled
        ? <EmailForm purpose="link" label="Enter your email address. We'll send a link: open it in this browser, then come back here." button="Send link"/>
        : <p className="text-muted">Email confirmation isn&apos;t available right now. Please come back later.</p>)
        : view.confirmed ? <PasswordForm hasPassword={false} fresh onDone={reload}/>
        : emailEnabled ? <EmailForm purpose="sign-in" label="For your security, confirm it's you first: we'll email a sign-in link. Open it in this browser, then choose your password." button="Email me a link"/>
        : <p className="text-muted">Sign out and sign in again, then choose your password.</p>}
    </div>
    <p className="meta mt-6 !text-[12px]">Not now? <button type="button" disabled={busy} onClick={() => void signOut()} className="text-link text-ink">Sign out</button>. The site works the same without an account.</p>
  </section>;
}

/** Set or change the account's password. */
function PasswordForm({hasPassword, fresh, onDone}: {hasPassword: boolean; fresh: boolean; onDone?: () => void}) {
  const id = useId();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ApiResult | null>(null);
  const needCurrent = hasPassword && !fresh;
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    const done = await callAccount("password/change", {current: needCurrent ? current : undefined, next});
    setBusy(false);
    if (done.ok && onDone) { onDone(); return; }
    setResult(done);
    if (done.ok) { setCurrent(""); setNext(""); }
  };
  return <form onSubmit={(event) => void submit(event)} className="mt-3 max-w-[420px] space-y-3">
    {needCurrent && <Field label="Current password" htmlFor={`${id}-current`}><PasswordInput id={`${id}-current`} name="current-password" value={current} onChange={setCurrent} autoComplete="current-password"/></Field>}
    <Field label={hasPassword ? "New password" : "Password"} htmlFor={`${id}-next`} hint={`At least ${PASSWORD_MIN} characters.`}><PasswordInput id={`${id}-next`} name="new-password" value={next} onChange={setNext} autoComplete="new-password" minLength={PASSWORD_MIN}/></Field>
    <button type="submit" disabled={busy} className="pill pill-active !py-2 disabled:opacity-60">{busy ? "Saving…" : hasPassword ? "Change password" : "Set password"}</button>
    <Message result={result}/>
  </form>;
}

function ConfirmPassword({busy, onConfirmed}: {busy: boolean; onConfirmed: () => void}) {
  const id = useId();
  const [password, setPassword] = useState("");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<ApiResult | null>(null);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSending(true);
    const done = await callAccount("password/confirm", {password});
    setSending(false);
    if (done.ok) onConfirmed(); else setResult(done);
  };
  return <form onSubmit={(event) => void submit(event)} className="mt-2 flex max-w-[460px] flex-wrap items-end gap-2">
    <div className="min-w-0 flex-1"><Field label="Your password" htmlFor={id}><PasswordInput id={id} name="current-password" value={password} onChange={setPassword} autoComplete="current-password"/></Field></div>
    <button type="submit" disabled={busy || sending} className="pill pill-active !py-2.5 disabled:opacity-60">{sending ? "Checking…" : "Confirm"}</button>
    <div className="w-full"><Message result={result}/></div>
  </form>;
}

/** The account page: sign in or create an account when signed out; manage it when signed in. */
/** The account card or page, with the Turnstile site key (null when the bot check is off) for its forms. */
export function AccountPanel({view, emailEnabled, turnstileSiteKey = null}: {view: AccountView | null; emailEnabled: boolean; turnstileSiteKey?: string | null}) {
  return <TurnstileProvider siteKey={turnstileSiteKey}><AccountPanelBody view={view} emailEnabled={emailEnabled}/></TurnstileProvider>;
}

function AccountPanelBody({view, emailEnabled}: {view: AccountView | null; emailEnabled: boolean}) {
  const supported = useSyncExternalStore(subscribeNever, passkeysSupported, () => false);
  const [busy, setBusy] = useState<string | null>(null);
  const [result, setResult] = useState<{key: string; value: ApiResult} | null>(null);
  const [replaced, setReplaced] = useState<Replaced | null>(null);
  const [open, setOpen] = useState<"password" | "email" | null>(null);
  const toggle = (key: "password" | "email") => setOpen((current) => current === key ? null : key);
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

  if (!view) return <AuthCard emailEnabled={emailEnabled} onSignedIn={signedIn}/>;
  if (needsSetup(view)) return <SetupGate view={view} emailEnabled={emailEnabled}/>;

  const importFile = async (file: File) => {
    let body: unknown;
    try { body = JSON.parse(await file.text()); } catch { setResult({key: "import", value: {ok: false, error: "That file isn't valid JSON."}}); return; }
    await run("import", () => callAccount("import", body), reload);
  };

  const signOut = (clear: boolean) => void run("signout", () => callAccount("signout", {clearBrowser: clear}), reload);
  const savedCount = view.preferences.filter((item) => item.at).length;

  return <div className="py-2 md:py-6">
    <header className="card flex flex-wrap items-center gap-x-5 gap-y-4 px-6 py-6 md:px-8 md:py-7">
      <Avatar/>
      <div className="min-w-0 flex-1">
        <h1 className="display text-[clamp(1.6rem,2.6vw,2.1rem)] leading-tight">Your account</h1>
        <p className="meta mt-1">{view.createdAt ? `Member since ${date(view.createdAt)}` : "Member"} · Account <span className="mono">{view.ref}</span></p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <Badge tone={view.emailLinked ? "ok" : "warn"}>{view.emailLinked ? "Email verified" : "Email not linked"}</Badge>
          <Badge tone={view.hasPassword ? "ok" : "warn"}>{view.hasPassword ? "Password set" : "No password"}</Badge>
          {view.passkeys.length > 0 && <Badge tone="ok">{view.passkeys.length === 1 ? "1 passkey" : `${view.passkeys.length} passkeys`}</Badge>}
        </div>
      </div>
      <button type="button" disabled={busy !== null} onClick={() => signOut(false)} className="pill w-full justify-center !py-1.5 disabled:opacity-60 sm:w-auto">{busy === "signout" ? "Signing out…" : "Sign out"}</button>
    </header>

    <div className="mt-2 grid gap-2 lg:grid-cols-[220px_minmax(0,1fr)]">
      <nav aria-label="Account sections" className="card self-start p-2 lg:sticky lg:top-24">
        <ul className="flex flex-wrap gap-1 lg:flex-col">
          {[["details", "Account details"], ["security", "Sign-in and security"], ["preferences", "Preferences"], ["data", "Your data"], ["delete", "Delete account"]].map(([id, label]) =>
            <li key={id}><a href={`#${id}`} className="block rounded-[var(--radius-control)] px-3 py-2 text-[14px] text-muted hover:bg-[var(--raised)] hover:text-ink">{label}</a></li>)}
          {view.admin && <li className="lg:mt-1 lg:border-t lg:hairline lg:pt-1"><a href="/admin" className="block rounded-[var(--radius-control)] px-3 py-2 text-[14px] text-muted hover:bg-[var(--raised)] hover:text-ink">Admin: users and sign-ups</a></li>}
        </ul>
      </nav>

      <div className="min-w-0 space-y-2">
        <Panel id="details" title="Account details">
          <Row label="Account ID"><span className="mono text-[13px]">{view.ref}</span></Row>
          <Row label="Member since">{view.createdAt ? date(view.createdAt) : "—"}</Row>
          <Row label="Last active">{view.lastSeenAt ? dateTime(view.lastSeenAt) : "—"}</Row>
          <Row label="Email address">
            {view.emailLinked ? <><Badge tone="ok">Verified</Badge>{view.emailVerifiedAt && <span className="meta ml-2">on {date(view.emailVerifiedAt)}</span>}
              <p className="meta mt-1">We keep it only as a one-way hash, so we can&apos;t show it here.</p></> : <span className="text-muted">Not linked</span>}
          </Row>
          <Row label="Plan">Free <span className="meta">· optional, never needed to use the site</span></Row>
        </Panel>

        <Panel id="security" title="Sign-in and security">
          <Row label="Password" action={view.hasPassword || view.confirmed ? <Toggle open={open === "password"} onClick={() => toggle("password")}>{view.hasPassword ? "Change" : "Set"}</Toggle> : undefined}>
            {view.hasPassword ? <>Set{view.passwordChangedAt && <span className="meta"> · last changed {date(view.passwordChangedAt)}</span>}</> : <span className="text-muted">Not set{!view.confirmed && ". Sign out and sign in again to add one."}</span>}
            {open === "password" && <PasswordForm hasPassword={view.hasPassword} fresh={view.confirmed}/>}
          </Row>
          <Row label="Email address" action={emailEnabled ? <Toggle open={open === "email"} onClick={() => toggle("email")}>{view.emailLinked ? "Change" : "Add"}</Toggle> : undefined}>
            {view.emailLinked ? <Badge tone="ok">Verified</Badge> : <span className="text-muted">Not linked</span>}
            {open === "email" && <EmailForm purpose="link" label={view.emailLinked ? "Your new email address. We'll send a link to confirm it." : "Add an email address so you can sign in and recover your account."} button="Send confirmation"/>}
          </Row>
          <Row label="Passkeys" action={supported ? <button type="button" disabled={busy !== null} onClick={() => void run("add", () => passkey("add"), reload)} className="pill pill-sm disabled:opacity-60">{busy === "add" ? "Waiting…" : "Add"}</button> : undefined}>
            {view.passkeys.length ? <ul className="space-y-1">{view.passkeys.map((key) => <li key={key.id} className="flex flex-wrap justify-between gap-x-4"><span className="mono text-[12px]">…{key.id}</span><span className="meta">added {date(key.createdAt)}{key.lastUsedAt ? ` · last used ${date(key.lastUsedAt)}` : ""}</span></li>)}</ul>
              : <span className="text-muted">None. A passkey lets this device sign you in with Face ID, Touch ID or its screen lock.</span>}
            {message("add")}
          </Row>
          <Row label="Signed-in browsers" action={view.sessions > 1 ? <button type="button" disabled={busy !== null} onClick={() => void run("others", () => callAccount("sessions/others"), reload)} className="pill pill-sm disabled:opacity-60">{busy === "others" ? "Signing out…" : "Sign out the others"}</button> : undefined}>
            {view.sessions <= 1 ? "Only this browser" : `${view.sessions} browsers, including this one`}
            {message("others")}
          </Row>
          <Row label="Shared computer">
            <button type="button" disabled={busy !== null} onClick={() => signOut(true)} className="text-link text-ink disabled:opacity-60">Sign out and clear this browser&apos;s settings</button>
            {message("signout")}
          </Row>
        </Panel>

        <Panel id="preferences" title="Preferences" note={`${savedCount} of ${view.preferences.length} saved. Saved ones follow you to every browser you sign in to; change any other on the site and it is saved too.`}>
          {view.preferences.map((item) => <Row key={item.label} label={item.label}>
            {item.at ? <><Badge tone="ok">Saved</Badge><span className="meta ml-2">{date(item.at)}</span></> : <span className="text-muted">Not saved yet</span>}
          </Row>)}
          <Row label="Analytics consent"><span className="text-muted">Never saved to your account: each browser asks for itself.</span></Row>
        </Panel>

        <Panel id="data" title="Your data">
          <Row label="Download" action={<a href="/api/account/export" className="pill pill-sm">Download JSON</a>}>Everything your account keeps, as one file.</Row>
          <Row label="Restore" action={<button type="button" onClick={() => fileInput.current?.click()} className="pill pill-sm">Choose file</button>}>
            Bring back preferences from a download.
            <input ref={fileInput} type="file" accept="application/json,.json" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (file) void importFile(file); event.target.value = ""; }}/>
            {message("import")}
          </Row>
        </Panel>

        <Panel id="delete" title="Delete account" danger>
          <div className="px-5 py-4 md:px-6">
            <p className="text-muted">Deletes your account, its password, passkeys, email hash and saved preferences straight away. This browser keeps its own settings. You can&apos;t undo it.</p>
            {!confirmed ? <div className="mt-4">
              <p className="meta">First, confirm it&apos;s you.</p>
              {view.hasPassword && <ConfirmPassword busy={busy !== null} onConfirmed={() => setConfirmed(true)}/>}
              {view.passkeys.length > 0 && supported && <button type="button" disabled={busy !== null} onClick={() => void run("confirm", () => passkey("confirm"), () => setConfirmed(true))} className="pill mt-3 !py-1.5 disabled:opacity-60">{busy === "confirm" ? "Waiting…" : "Confirm with a passkey"}</button>}
              {emailEnabled && view.emailLinked && <EmailForm purpose="confirm" label="Or confirm by email: enter your address, then open the link in this browser and come back here." button="Send confirmation"/>}
            </div> : <button type="button" disabled={busy !== null} onClick={() => void run("delete", () => callAccount("delete"), reload)} className="pill mt-4 !py-1.5 !bg-[var(--danger,#e5484d)] !text-white disabled:opacity-60">Delete my account now</button>}
            {message("confirm", "delete")}
          </div>
        </Panel>
      </div>
    </div>
  </div>;
}
