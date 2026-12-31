"use client";

import {useRouter} from "next/navigation";
import {useId, useMemo, useRef, useState, type ReactNode} from "react";
import {syncPreference} from "@/lib/account/sync-client";
import {MAX_PICKS, MAX_TRACKERS, MAX_TRACKER_NAME, TRACKERS_COOKIE, newTrackerId, serializeTrackers, type Tracker, type TrackerPicks, type TrackerView} from "@/lib/frontier/trackers-cookie";
import {COINS, MAX_ASSETS, SUGGESTED_STOCKS, assetKey, normalizeTicker, parseAssetKey} from "@/lib/markets/assets";

export type TrackerOption = {slug: string; name: string; group: string; groupTitle: string; hue: string; parent?: string};
export type TrackerGroupOption = {key: string; title: string; summary?: string; hue: string; size: number};

const LEGACY_COOKIES = ["fd-watch", "fd-tracker-focus"];

/** Writes every tracker to the cookie (and the account, when signed in) and clears the older single-list cookies. */
export function saveTrackers(trackers: readonly Tracker[]) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  const value = serializeTrackers(trackers);
  document.cookie = `${TRACKERS_COOKIE}=${value}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
  for (const name of LEGACY_COOKIES) document.cookie = `${name}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
  syncPreference("trackers", value);
}

const chip = (on: boolean, disabled = false) =>
  `inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-[13px] transition-colors ${on ? "border-[var(--ink)] bg-[var(--raised)] text-ink" : "hairline text-muted hover:text-ink"} ${disabled ? "cursor-not-allowed opacity-40" : ""}`;

/** A selectable row or tile: a soft panel that gains an ink edge when chosen. */
const panel = (on: boolean, disabled = false) =>
  `flex cursor-pointer items-center gap-3 rounded-[var(--radius-control)] border px-3 py-2.5 text-left transition-colors ${on ? "border-[var(--ink)] bg-[var(--raised)]" : "hairline hover:bg-[var(--raised)]"} ${disabled ? "cursor-not-allowed opacity-45" : ""}`;

/** The round tick on a row. Inside a .hue-N element it takes the group's colour. */
function Tick({on}: {on: boolean}) {
  return <span aria-hidden className={`grid size-[18px] shrink-0 place-items-center rounded-full border text-[11px] leading-none ${on ? "border-transparent bg-[var(--hue,var(--ink))] text-[var(--surface)]" : "hairline"}`}>{on ? "✓" : ""}</span>;
}

type Step = {kind: "home"} | {kind: "group"; key: string};
type Draft = {name: string; view: TrackerView; picks: TrackerPicks};

type Props = {
  trackers: readonly Tracker[];
  /** The tracker to edit; without it the dialog creates a new one. */
  editId?: string;
  groups: readonly TrackerGroupOption[];
  options: readonly TrackerOption[];
  /** Called after saving instead of refreshing the page (the board uses it to place a new tracker). */
  onSaved?: (next: Tracker[], id: string) => void;
  triggerClassName?: string;
  triggerLabel?: string;
};

/**
 * The dialog that creates or edits a tracker. Step one picks News or Prices: News shows a tile per group, Prices shows
 * coins and stocks. Opening a group lists its names, with a switch to follow the whole group; a name with narrower
 * names under it (Stablecoins) offers those right there, so a visitor can follow one coin or several.
 */
export function TrackerEditor({trackers, editId, groups, options, onSaved, triggerClassName, triggerLabel}: Props) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const editing = trackers.find((tracker) => tracker.id === editId);
  const blank = (): Draft => editing
    ? {name: editing.name, view: editing.view, picks: {groups: [...editing.picks.groups], slugs: [...editing.picks.slugs], assets: [...(editing.picks.assets ?? [])]}}
    : {name: "", view: "ring", picks: {groups: [], slugs: [], assets: []}};
  const [draft, setDraft] = useState(blank);
  const [step, setStep] = useState<Step>({kind: "home"});
  const [newsView, setNewsView] = useState<TrackerView>("ring");
  const [query, setQuery] = useState("");
  const [ticker, setTicker] = useState("");
  const [tickerError, setTickerError] = useState("");
  const titleId = useId();
  const nameId = useId();

  const {picks} = draft;
  const prices = draft.view === "prices";
  const count = picks.groups.length + picks.slugs.length;
  const full = count >= MAX_PICKS;
  const atLimit = !editing && trackers.length >= MAX_TRACKERS;
  const assets = picks.assets ?? [];
  const assetsFull = assets.length >= MAX_ASSETS;
  const bySlug = useMemo(() => new Map(options.map((option) => [option.slug, option])), [options]);
  const childrenOf = useMemo(() => {
    const map = new Map<string, TrackerOption[]>();
    for (const option of options) if (option.parent) map.set(option.parent, [...(map.get(option.parent) ?? []), option]);
    return map;
  }, [options]);
  const group = step.kind === "group" ? groups.find((g) => g.key === step.key) : undefined;

  // ---- Changing what the tracker follows
  const setPicks = (update: (p: TrackerPicks) => TrackerPicks) => setDraft((d) => ({...d, picks: update(d.picks)}));
  const toggleGroup = (key: string) => setPicks((p) => p.groups.includes(key)
    ? {...p, groups: p.groups.filter((k) => k !== key)}
    : full ? p : {...p, groups: [...p.groups, key], slugs: p.slugs.filter((slug) => bySlug.get(slug)?.group !== key)});
  const toggleName = (slug: string) => setPicks((p) => {
    if (p.slugs.includes(slug)) return {...p, slugs: p.slugs.filter((s) => s !== slug && bySlug.get(s)?.parent !== slug)};
    if (full) return p;
    // A name and its parent are alternatives: picking one single coin replaces "all stablecoins", and the reverse.
    const parent = bySlug.get(slug)?.parent;
    const without = p.slugs.filter((s) => s !== parent && bySlug.get(s)?.parent !== slug);
    return {...p, slugs: [...without, slug]};
  });
  const followEverything = () => setPicks((p) => ({...p, groups: [], slugs: []}));
  const toggleAsset = (key: string) => setPicks((p) => {
    const list = p.assets ?? [];
    return list.includes(key) ? {...p, assets: list.filter((k) => k !== key)} : list.length >= MAX_ASSETS ? p : {...p, assets: [...list, key]};
  });
  const addTicker = () => {
    const symbol = normalizeTicker(ticker);
    if (!symbol) { setTickerError("Type a US ticker, like AAPL or BRK.B."); return; }
    const key = assetKey({kind: "stock", code: symbol});
    if (!assets.includes(key)) toggleAsset(key);
    setTicker(""); setTickerError("");
  };
  const setKind = (kind: "news" | "prices") => {
    if (kind === "prices" && !prices) { setNewsView(draft.view); setDraft((d) => ({...d, view: "prices"})); }
    if (kind === "news" && prices) setDraft((d) => ({...d, view: newsView}));
  };
  const go = (next: Step) => { setStep(next); setQuery(""); requestAnimationFrame(() => stepHeading.current?.focus()); };

  // ---- Saving
  const autoName = () => {
    if (prices) return "Prices";
    if (count === 0) return "Everything";
    const groupKeys = new Set([...picks.groups, ...picks.slugs.map((slug) => bySlug.get(slug)?.group)]);
    if (groupKeys.size === 1 && picks.groups.length === 1 && picks.slugs.length === 0) return groups.find((g) => g.key === picks.groups[0])?.title ?? "My tracker";
    // Single coins under one parent take the parent's name ("Stablecoins"); two short names are named outright.
    const parents = new Set(picks.slugs.map((slug) => bySlug.get(slug)?.parent ?? slug));
    if (picks.groups.length === 0 && picks.slugs.length === 1) return bySlug.get(picks.slugs[0])?.name ?? "My tracker";
    if (picks.groups.length === 0 && parents.size === 1) { const [only] = [...parents]; return bySlug.get(only)?.name ?? "My tracker"; }
    const joined = picks.slugs.map((slug) => bySlug.get(slug)?.name ?? slug).join(" and ");
    if (picks.groups.length === 0 && picks.slugs.length <= 2 && joined.length <= 22) return joined;
    if (groupKeys.size === 1) { const [key] = [...groupKeys]; return groups.find((g) => g.key === key)?.title ?? "My tracker"; }
    return "My tracker";
  };
  const open = () => { const d = blank(); setDraft(d); setNewsView(d.view === "prices" ? "ring" : d.view); setStep({kind: "home"}); setQuery(""); setTicker(""); setTickerError(""); dialog.current?.showModal(); };
  const finish = (next: Tracker[], id: string) => {
    saveTrackers(next);
    dialog.current?.close();
    if (onSaved) onSaved(next, id); else router.refresh();
  };
  const save = () => {
    const name = (draft.name.trim() || (editing && editing.name) || autoName()).slice(0, MAX_TRACKER_NAME);
    // A tracker keeps only what its view uses: names and groups, or coins and tickers.
    const kept: TrackerPicks = prices ? {groups: [], slugs: [], assets} : {groups: picks.groups, slugs: picks.slugs};
    if (editing) finish(trackers.map((t) => t.id === editing.id ? {...t, name, view: draft.view, picks: kept} : t), editing.id);
    else { const id = newTrackerId(trackers); finish([...trackers, {id, name, view: draft.view, picks: kept}], id); }
  };
  const remove = () => { if (editing) finish(trackers.filter((t) => t.id !== editing.id), editing.id); };

  const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  const summary = prices
    ? `${plural(assets.length, "price")} · up to ${MAX_ASSETS}`
    : count === 0 ? "Follows everything" : `${[picks.groups.length && plural(picks.groups.length, "group"), picks.slugs.length && plural(picks.slugs.length, "name")].filter(Boolean).join(", ")} · up to ${MAX_PICKS}`;
  const q = query.trim().toLowerCase();
  const matches = q ? options.filter((option) => option.name.toLowerCase().includes(q) || option.groupTitle.toLowerCase().includes(q)) : [];

  // ---- Pieces
  const nameRow = (option: TrackerOption, wholeGroup: boolean) => {
    const on = wholeGroup || picks.slugs.includes(option.slug);
    const disabled = wholeGroup || (!on && full);
    return <label key={option.slug} className={`${option.hue} ${panel(on, disabled)}`}>
      <input type="checkbox" checked={on} disabled={disabled} onChange={() => toggleName(option.slug)} className="sr-only"/>
      <Tick on={on}/><span className="min-w-0 text-[14px]">{option.name}</span>
    </label>;
  };
  // A name with narrower names under it: the row, then (once chosen) "all of them" or single ones.
  const familyRow = (option: TrackerOption, kids: readonly TrackerOption[], wholeGroup: boolean) => {
    const parentOn = picks.slugs.includes(option.slug);
    const kidsOn = kids.filter((kid) => picks.slugs.includes(kid.slug));
    const on = wholeGroup || parentOn || kidsOn.length > 0;
    const toggle = () => on ? setPicks((p) => ({...p, slugs: p.slugs.filter((s) => s !== option.slug && bySlug.get(s)?.parent !== option.slug)})) : toggleName(option.slug);
    return <div key={option.slug} className={`${option.hue} sm:col-span-2 rounded-[var(--radius-control)] ${on && !wholeGroup ? "bg-[var(--raised)] ring-1 ring-[var(--ink)]" : ""}`}>
      <label className={`${panel(on && wholeGroup, wholeGroup || (!on && full))} ${on && !wholeGroup ? "!border-transparent" : ""}`}>
        <input type="checkbox" checked={on} disabled={wholeGroup || (!on && full)} onChange={toggle} className="sr-only"/>
        <Tick on={on}/>
        <span className="min-w-0 flex-1 text-[14px]">{option.name}</span>
        {!on && <span className="text-[12px] text-muted">{plural(kids.length, "coin")} inside</span>}
      </label>
      {on && !wholeGroup && <fieldset className="px-3 pb-3">
        <legend className="sr-only">Which {option.name.toLowerCase()}</legend>
        <p className="mb-2 pl-[30px] text-[12px] text-muted">All of them, or just the ones you pick:</p>
        <div className="flex flex-wrap gap-1.5 pl-[30px]">
          <button type="button" onClick={() => toggleName(option.slug)} aria-pressed={parentOn} className={chip(parentOn)}>All {option.name.toLowerCase()}</button>
          {kids.map((kid) => {
            const kidOn = picks.slugs.includes(kid.slug);
            return <button key={kid.slug} type="button" onClick={() => toggleName(kid.slug)} aria-pressed={kidOn} disabled={!kidOn && full} className={chip(kidOn, !kidOn && full)}>
              <span aria-hidden className={`hue-dot size-2 rounded-full ${kidOn ? "" : "opacity-40"}`}/>{kid.name}
            </button>;
          })}
        </div>
      </fieldset>}
    </div>;
  };

  const groupStatus = (key: string, size: number): {text: string; on: boolean} => {
    if (picks.groups.includes(key)) return {text: `All ${size}`, on: true};
    const n = picks.slugs.filter((slug) => bySlug.get(slug)?.group === key).length;
    return n ? {text: `${n} of ${size}`, on: true} : {text: plural(size, "name"), on: false};
  };

  let body: ReactNode;
  if (group) {
    const whole = picks.groups.includes(group.key);
    const top = options.filter((option) => option.group === group.key && !option.parent);
    const shown = q ? options.filter((option) => option.group === group.key && option.name.toLowerCase().includes(q)) : top;
    body = <div className={group.hue}>
      <button type="button" onClick={() => toggleGroup(group.key)} aria-pressed={whole} disabled={!whole && full}
        className={`${panel(whole, !whole && full)} w-full`}>
        <Tick on={whole}/>
        <span className="min-w-0 flex-1"><span className="block text-[14px]">Follow all of {group.title}</span><span className="block text-[12px] text-muted">{plural(group.size, "name")}, and any we add later</span></span>
      </button>
      <div className="mt-5 flex items-center justify-between gap-3">
        <p className="eyebrow">{whole ? "Following every name" : "Or pick names"}</p>
        {group.size > 8 && <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search names" aria-label={`Search ${group.title}`}
          className="w-44 rounded-full border hairline bg-[var(--raised)] px-3 py-1.5 text-[13px] outline-none placeholder:text-muted focus:border-[var(--ink)]"/>}
      </div>
      {shown.length === 0 && <p className="mt-3 text-[14px] text-muted">No name in {group.title} matches “{query}”.</p>}
      <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
        {shown.map((option) => {
          const kids = childrenOf.get(option.slug);
          return kids && !q ? familyRow(option, kids, whole) : nameRow(option, whole);
        })}
      </div>
    </div>;
  } else if (prices) {
    body = <>
      <p className="eyebrow">Stocks</p>
      <div className="mt-2 flex gap-2">
        <input value={ticker} onChange={(event) => { setTicker(event.target.value); setTickerError(""); }} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addTicker(); } }}
          placeholder="Any US ticker, like NVDA" aria-label="Stock ticker" aria-invalid={tickerError ? true : undefined} maxLength={8} autoCapitalize="characters" spellCheck={false}
          className="min-w-0 flex-1 rounded-full border hairline bg-[var(--raised)] px-4 py-2 text-[14px] uppercase outline-none placeholder:normal-case placeholder:text-muted focus:border-[var(--ink)]"/>
        <button type="button" onClick={addTicker} disabled={assetsFull} className="pill !py-1.5 disabled:cursor-not-allowed disabled:opacity-40">Add</button>
      </div>
      {tickerError && <p className="mt-1.5 text-[12px] text-rust" role="alert">{tickerError}</p>}
      <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Popular stocks">
        {SUGGESTED_STOCKS.map((stock) => {
          const key = assetKey({kind: "stock", code: stock.symbol});
          const on = assets.includes(key);
          return <button key={key} type="button" onClick={() => toggleAsset(key)} aria-pressed={on} disabled={!on && assetsFull} className={chip(on, !on && assetsFull)}>
            <span className="mono text-[12px]">{stock.symbol}</span><span className="text-muted">{stock.name}</span>
          </button>;
        })}
        {assets.filter((key) => key.startsWith("stock:") && !SUGGESTED_STOCKS.some((stock) => key === `stock:${stock.symbol}`)).map((key) =>
          <button key={key} type="button" onClick={() => toggleAsset(key)} aria-pressed className={chip(true)}><span className="mono text-[12px]">{parseAssetKey(key)?.code ?? key}</span><span aria-hidden className="text-muted">×</span></button>)}
      </div>
      <p className="mt-1.5 text-[12px] text-muted">US-listed stocks and funds. A ticker the price provider doesn&rsquo;t know shows &ldquo;no quote&rdquo;.</p>
      <p className="eyebrow mt-6">Coins</p>
      <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
        {COINS.map((coin) => {
          const key = assetKey({kind: "coin", code: coin.id});
          const on = assets.includes(key);
          return <label key={coin.id} className={panel(on, !on && assetsFull)}>
            <input type="checkbox" checked={on} disabled={!on && assetsFull} onChange={() => toggleAsset(key)} className="sr-only"/>
            <Tick on={on}/><span className="min-w-0 truncate text-[14px]">{coin.name}</span><span className="mono ml-auto text-[11px] text-muted">{coin.symbol}</span>
          </label>;
        })}
      </div>
    </>;
  } else {
    body = <>
      <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search every name" aria-label="Search names"
        className="w-full rounded-full border hairline bg-[var(--raised)] px-4 py-2 text-[14px] outline-none placeholder:text-muted focus:border-[var(--ink)]"/>
      {q ? <>
        {matches.length === 0 && <p className="mt-4 text-[14px] text-muted">No tracked name matches “{query}”.</p>}
        <div className="mt-4 grid gap-1.5 sm:grid-cols-2">{matches.map((option) => nameRow(option, picks.groups.includes(option.group)))}</div>
      </> : <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <button type="button" onClick={followEverything} aria-pressed={count === 0} className={`${panel(count === 0)} sm:col-span-2`}>
          <Tick on={count === 0}/>
          <span className="min-w-0 flex-1"><span className="block text-[14px]">Everything</span><span className="block text-[12px] text-muted">Every name we track, across all {groups.length} groups</span></span>
        </button>
        {groups.map((g) => {
          const status = groupStatus(g.key, g.size);
          return <button key={g.key} type="button" onClick={() => go({kind: "group", key: g.key})} className={`${g.hue} ${panel(status.on)} items-start !py-3`}>
            <span aria-hidden className="hue-dot mt-1.5 size-2.5 shrink-0 rounded-full"/>
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-2"><span className="text-[14px]">{g.title}</span><span className={`mono shrink-0 text-[11px] ${status.on ? "text-ink" : "text-muted"}`}>{status.text}</span></span>
              {g.summary && <span className="mt-0.5 line-clamp-2 text-[12px] leading-4 text-muted">{g.summary}</span>}
            </span>
            <span aria-hidden className="mt-0.5 text-muted">›</span>
          </button>;
        })}
      </div>}
      {count > 0 && !q && <div className="mt-5">
        <p className="eyebrow mb-2">Following</p>
        <div className="flex flex-wrap gap-1.5">
          {picks.groups.map((key) => { const g = groups.find((x) => x.key === key); return <button key={key} type="button" onClick={() => toggleGroup(key)} aria-label={`Stop following all of ${g?.title ?? key}`} className={`${g?.hue ?? ""} ${chip(true)}`}><span aria-hidden className="hue-dot size-2 rounded-full"/>All · {g?.title ?? key} <span aria-hidden className="text-muted">×</span></button>; })}
          {picks.slugs.map((slug) => { const o = bySlug.get(slug); return <button key={slug} type="button" onClick={() => toggleName(slug)} aria-label={`Stop following ${o?.name ?? slug}`} className={`${o?.hue ?? ""} ${chip(true)}`}><span aria-hidden className="hue-dot size-2 rounded-full"/>{o?.name ?? slug} <span aria-hidden className="text-muted">×</span></button>; })}
        </div>
      </div>}
    </>;
  }

  return <>
    <button type="button" data-no-drag="" onClick={open} disabled={atLimit} title={atLimit ? `Up to ${MAX_TRACKERS} trackers` : undefined}
      className={triggerClassName ?? "relative z-10 shrink-0 cursor-pointer rounded-full border border-current/20 px-2.5 py-0.5 text-[12px] opacity-80 transition-opacity hover:opacity-100"}>
      {triggerLabel ?? (editing ? "Edit" : "New tracker")}
    </button>
    <dialog ref={dialog} data-no-drag="" aria-labelledby={titleId} className="m-auto h-[min(46rem,calc(100dvh-2rem))] w-[min(44rem,calc(100vw-2rem))] rounded-[20px] border hairline bg-[var(--surface)] p-0 text-ink shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm">
      <form method="dialog" onSubmit={(event) => { event.preventDefault(); save(); }} className="flex h-full flex-col">
        <div className="border-b hairline px-6 pt-5 pb-4">
          {group ? <>
            <button type="button" onClick={() => go({kind: "home"})} className="-ml-1 inline-flex cursor-pointer items-center gap-1 rounded-full px-1 text-[13px] text-muted hover:text-ink">‹ All groups</button>
            <h2 id={titleId} ref={stepHeading} tabIndex={-1} className={`${group.hue} mt-1 flex items-center gap-2.5 text-lg tracking-[-.02em] outline-none`}><span aria-hidden className="hue-dot size-2.5 rounded-full"/>{group.title}</h2>
            {group.summary && <p className="mt-1 text-[13px] text-muted">{group.summary}</p>}
          </> : <>
            <h2 id={titleId} ref={stepHeading} tabIndex={-1} className="text-lg tracking-[-.02em] outline-none">{editing ? `Edit ${editing.name}` : "New tracker"}</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
              <div>
                <label htmlFor={nameId} className="eyebrow">Name</label>
                <input id={nameId} value={draft.name} maxLength={MAX_TRACKER_NAME} onChange={(event) => setDraft((d) => ({...d, name: event.target.value}))} placeholder={autoName()}
                  className="mt-1.5 w-full rounded-full border hairline bg-[var(--raised)] px-4 py-2 text-[14px] outline-none placeholder:text-muted focus:border-[var(--ink)]"/>
              </div>
              <div role="radiogroup" aria-label="Follow" className="flex gap-1 rounded-full border hairline p-1">
                {(["news", "prices"] as const).map((kind) => {
                  const on = (kind === "prices") === prices;
                  return <button key={kind} type="button" role="radio" aria-checked={on} onClick={() => setKind(kind)}
                    className={`cursor-pointer rounded-full px-4 py-1.5 text-[13px] transition-colors ${on ? "bg-[var(--ink)] text-[var(--surface)]" : "text-muted hover:text-ink"}`}>
                    {kind === "news" ? "News" : "Prices"}
                  </button>;
                })}
              </div>
            </div>
            {!prices && <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="text-[12px] text-muted">Show as</span>
              <div role="radiogroup" aria-label="Show as" className="flex gap-1.5">
                {(["ring", "list"] as const).map((view) => <button key={view} type="button" role="radio" aria-checked={draft.view === view} onClick={() => setDraft((d) => ({...d, view}))} className={chip(draft.view === view)}>
                  {view === "ring" ? "Overview" : "List"}
                </button>)}
              </div>
              <span className="text-[12px] text-muted">{draft.view === "ring" ? "Names ranked by mentions" : "Each name with its newest headline"}</span>
            </div>}
            {prices && <p className="mt-3 text-[12px] text-muted">Live prices for coins and stocks, from one month to all time.</p>}
          </>}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{body}</div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t hairline px-6 py-4">
          <div className="flex items-center gap-3">
            {editing && step.kind === "home" && <button type="button" onClick={remove} className="pill !py-1.5 text-rust hover:text-ink">Delete tracker</button>}
            <p className="meta" aria-live="polite">{summary}</p>
          </div>
          <div className="flex gap-2">
            {group
              ? <button type="button" onClick={() => go({kind: "home"})} className="pill !py-1.5 text-muted hover:text-ink">Back</button>
              : <button type="button" onClick={() => dialog.current?.close()} className="pill !py-1.5 text-muted hover:text-ink">Cancel</button>}
            <button type="submit" className="pill pill-active !py-1.5">{editing ? "Save" : "Add tracker"}</button>
          </div>
        </div>
      </form>
    </dialog>
  </>;
}
