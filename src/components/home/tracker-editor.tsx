"use client";

import {useRouter} from "next/navigation";
import {useId, useMemo, useRef, useState} from "react";
import {syncPreference} from "@/lib/account/sync-client";
import {MAX_PICKS, MAX_TRACKERS, MAX_TRACKER_NAME, TRACKERS_COOKIE, newTrackerId, serializeTrackers, type Tracker, type TrackerPicks, type TrackerView} from "@/lib/frontier/trackers-cookie";

export type TrackerOption = {slug: string; name: string; group: string; groupTitle: string; hue: string};
export type TrackerGroupOption = {key: string; title: string; hue: string; size: number};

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

/** The dialog that creates a tracker or edits one: its name, overview or list, and what it follows. */
export function TrackerEditor({trackers, editId, groups, options, onSaved, triggerClassName, triggerLabel}: Props) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const editing = trackers.find((tracker) => tracker.id === editId);
  const blank = (): {name: string; view: TrackerView; picks: TrackerPicks} => editing
    ? {name: editing.name, view: editing.view, picks: {groups: [...editing.picks.groups], slugs: [...editing.picks.slugs]}}
    : {name: "", view: "ring", picks: {groups: [], slugs: []}};
  const [draft, setDraft] = useState(blank);
  const [query, setQuery] = useState("");
  const titleId = useId();
  const nameId = useId();
  const {picks} = draft;
  const count = picks.groups.length + picks.slugs.length;
  const full = count >= MAX_PICKS;
  const atLimit = !editing && trackers.length >= MAX_TRACKERS;
  const byGroup = useMemo(() => {
    const q = query.trim().toLowerCase();
    return groups.map((group) => ({group, items: options.filter((option) => option.group === group.key && (!q || option.name.toLowerCase().includes(q)))})).filter(({items}) => items.length);
  }, [groups, options, query]);

  const setPicks = (update: (p: TrackerPicks) => TrackerPicks) => setDraft((d) => ({...d, picks: update(d.picks)}));
  const toggleGroup = (key: string) => setPicks((p) => p.groups.includes(key)
    ? {...p, groups: p.groups.filter((k) => k !== key)}
    : full ? p : {groups: [...p.groups, key], slugs: p.slugs.filter((slug) => options.find((o) => o.slug === slug)?.group !== key)});
  const toggleName = (slug: string) => setPicks((p) => p.slugs.includes(slug) ? {...p, slugs: p.slugs.filter((s) => s !== slug)} : full ? p : {...p, slugs: [...p.slugs, slug]});

  const open = () => { setDraft(blank()); setQuery(""); dialog.current?.showModal(); };
  const finish = (next: Tracker[], id: string) => {
    saveTrackers(next);
    dialog.current?.close();
    if (onSaved) onSaved(next, id); else router.refresh();
  };
  const save = () => {
    const name = draft.name.trim().slice(0, MAX_TRACKER_NAME) || (editing?.name ?? "New tracker");
    if (editing) finish(trackers.map((t) => t.id === editing.id ? {...t, name, view: draft.view, picks: draft.picks} : t), editing.id);
    else { const id = newTrackerId(trackers); finish([...trackers, {id, name, view: draft.view, picks: draft.picks}], id); }
  };
  const remove = () => { if (editing) finish(trackers.filter((t) => t.id !== editing.id), editing.id); };
  const summary = count === 0 ? "Follows everything" : [picks.groups.length && `${picks.groups.length} ${picks.groups.length === 1 ? "group" : "groups"}`, picks.slugs.length && `${picks.slugs.length} ${picks.slugs.length === 1 ? "name" : "names"}`].filter(Boolean).join(", ");

  return <>
    <button type="button" data-no-drag="" onClick={open} disabled={atLimit} title={atLimit ? `Up to ${MAX_TRACKERS} trackers` : undefined}
      className={triggerClassName ?? "relative z-10 cursor-pointer rounded-full border border-current/20 px-2.5 py-0.5 text-[12px] opacity-80 transition-opacity hover:opacity-100"}>
      {triggerLabel ?? (editing ? "Edit" : "New tracker")}
    </button>
    <dialog ref={dialog} data-no-drag="" aria-labelledby={titleId} className="m-auto w-[min(38rem,calc(100vw-2rem))] max-h-[min(48rem,calc(100dvh-2rem))] rounded-[20px] border hairline bg-[var(--surface)] p-0 text-ink shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm">
      <form method="dialog" onSubmit={(event) => { event.preventDefault(); save(); }} className="flex max-h-[inherit] flex-col">
        <div className="border-b hairline px-6 pt-6 pb-4">
          <h2 id={titleId} className="text-lg tracking-[-.02em]">{editing ? `Edit ${editing.name}` : "New tracker"}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
            <div>
              <label htmlFor={nameId} className="eyebrow">Name</label>
              <input id={nameId} value={draft.name} maxLength={MAX_TRACKER_NAME} onChange={(event) => setDraft((d) => ({...d, name: event.target.value}))} placeholder="AI labs, Crypto, Robots…"
                className="mt-1.5 w-full rounded-full border hairline bg-[var(--raised)] px-4 py-2 text-[14px] outline-none placeholder:text-muted focus:border-[var(--ink)]"/>
            </div>
            <div role="radiogroup" aria-label="Show as" className="flex gap-1.5">
              {(["ring", "list"] as const).map((view) => <button key={view} type="button" role="radio" aria-checked={draft.view === view} onClick={() => setDraft((d) => ({...d, view}))} className={chip(draft.view === view)}>
                {view === "ring" ? "Overview" : "List"}
              </button>)}
            </div>
          </div>
          <p className="mt-2 text-[12px] text-muted">Overview ranks what it follows by mentions (following everything, it shows each group&rsquo;s share as a ring); List shows each name with its newest headline.</p>
          <p className="eyebrow mt-5">Follows</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button type="button" onClick={() => setPicks(() => ({groups: [], slugs: []}))} aria-pressed={count === 0} className={chip(count === 0)}>Everything</button>
            {groups.map((group) => {
              const on = picks.groups.includes(group.key);
              return <button key={group.key} type="button" onClick={() => toggleGroup(group.key)} aria-pressed={on} disabled={!on && full} className={`${group.hue} ${chip(on, !on && full)}`}>
                <span aria-hidden className={`hue-dot size-2 rounded-full ${on ? "" : "opacity-50"}`}/>All · {group.title} <span className="mono text-[11px] text-muted">{group.size}</span>
              </button>;
            })}
          </div>
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Or search single names" aria-label="Search names" className="mt-4 w-full rounded-full border hairline bg-[var(--raised)] px-4 py-2 text-[14px] outline-none placeholder:text-muted focus:border-[var(--ink)]"/>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
          {byGroup.length === 0 && <p className="text-[14px] text-muted">No tracked name matches “{query}”.</p>}
          {byGroup.map(({group, items}) => {
            const whole = picks.groups.includes(group.key);
            return <fieldset key={group.key} className="mb-5 last:mb-0">
              <legend className="eyebrow mb-2">{group.title}{whole && <span className="ml-2 normal-case tracking-normal text-muted">· whole group followed</span>}</legend>
              <div className="flex flex-wrap gap-1.5">{items.map((option) => {
                const on = whole || picks.slugs.includes(option.slug);
                const disabled = whole || (!on && full);
                return <label key={option.slug} className={`${option.hue} ${chip(on, disabled)}`}>
                  <input type="checkbox" checked={on} disabled={disabled} onChange={() => toggleName(option.slug)} className="sr-only"/>
                  <span aria-hidden className={`hue-dot size-2 rounded-full ${on ? "" : "opacity-50"}`}/>{option.name}
                </label>;
              })}</div>
            </fieldset>;
          })}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t hairline px-6 py-4">
          <div className="flex items-center gap-3">
            {editing && <button type="button" onClick={remove} className="pill !py-1.5 text-rust hover:text-ink">Delete tracker</button>}
            <p className="meta" aria-live="polite">{summary} · up to {MAX_PICKS}</p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => dialog.current?.close()} className="pill !py-1.5 text-muted hover:text-ink">Cancel</button>
            <button type="submit" className="pill pill-active !py-1.5">{editing ? "Save" : "Add tracker"}</button>
          </div>
        </div>
      </form>
    </dialog>
  </>;
}
