"use client";

import {useRouter} from "next/navigation";
import {useId, useMemo, useRef, useState} from "react";
import {syncPreference} from "@/lib/account/sync-client";
import {MAX_FOCUS, TRACKER_FOCUS_COOKIE, focusCookieValue} from "@/lib/frontier/tracker-focus-cookie";

type TrackerFocus = {groups: string[]; slugs: string[]};
import type {WatchOption} from "./watchlist-editor";

export type FocusGroup = {key: string; title: string; hue: string; size: number};

function saveFocus(focus: TrackerFocus) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  const value = focusCookieValue(focus);
  document.cookie = value
    ? `${TRACKER_FOCUS_COOKIE}=${value}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`
    : `${TRACKER_FOCUS_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
  syncPreference("focus", value || null);
}

const chip = (on: boolean, disabled = false) =>
  `inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-[13px] transition-colors ${on ? "border-[var(--ink)] bg-[var(--raised)] text-ink" : "hairline text-muted hover:text-ink"} ${disabled ? "cursor-not-allowed opacity-40" : ""}`;

/** The Tracker tile's "Choose" button and dialog: follow everything, whole groups, single names, or a mix. */
export function TrackerFocusEditor({initial, groups, options}: {initial: TrackerFocus; groups: readonly FocusGroup[]; options: readonly WatchOption[]}) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [focus, setFocus] = useState<TrackerFocus>(initial);
  const [query, setQuery] = useState("");
  const titleId = useId();
  const count = focus.groups.length + focus.slugs.length;
  const full = count >= MAX_FOCUS;
  const byGroup = useMemo(() => {
    const q = query.trim().toLowerCase();
    return groups.map((group) => ({group, items: options.filter((option) => option.group === group.key && (!q || option.name.toLowerCase().includes(q)))})).filter(({items}) => items.length);
  }, [groups, options, query]);

  const open = () => { setFocus(initial); setQuery(""); dialog.current?.showModal(); };
  const toggleGroup = (key: string) => setFocus((f) => f.groups.includes(key)
    ? {...f, groups: f.groups.filter((k) => k !== key)}
    : full ? f : {groups: [...f.groups, key], slugs: f.slugs.filter((slug) => options.find((o) => o.slug === slug)?.group !== key)});
  const toggleName = (slug: string) => setFocus((f) => f.slugs.includes(slug) ? {...f, slugs: f.slugs.filter((s) => s !== slug)} : full ? f : {...f, slugs: [...f.slugs, slug]});
  const save = () => { saveFocus(focus); dialog.current?.close(); router.refresh(); };
  const summary = count === 0 ? "Following everything" : [focus.groups.length && `${focus.groups.length} ${focus.groups.length === 1 ? "group" : "groups"}`, focus.slugs.length && `${focus.slugs.length} ${focus.slugs.length === 1 ? "name" : "names"}`].filter(Boolean).join(", ");

  return <>
    <button type="button" data-no-drag="" onClick={open} className="relative z-10 cursor-pointer rounded-full border border-white/15 px-2.5 py-0.5 text-[12px] text-inverse-muted transition-colors hover:border-white/40 hover:text-white">Choose</button>
    <dialog ref={dialog} data-no-drag="" aria-labelledby={titleId} className="m-auto w-[min(38rem,calc(100vw-2rem))] max-h-[min(46rem,calc(100dvh-2rem))] rounded-[20px] border hairline bg-[var(--surface)] p-0 text-ink shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm">
      <form method="dialog" onSubmit={(event) => { event.preventDefault(); save(); }} className="flex max-h-[inherit] flex-col">
        <div className="border-b hairline px-6 pt-6 pb-4">
          <h2 id={titleId} className="text-lg tracking-[-.02em]">What the Tracker tile follows</h2>
          <p className="mt-1 text-[13px] text-muted">Everything, whole groups, single names, or a mix: up to {MAX_FOCUS}. Saved in this browser{" "}and in your account if you are signed in.</p>
          <div className="mt-4 flex flex-wrap gap-1.5">
            <button type="button" onClick={() => setFocus({groups: [], slugs: []})} aria-pressed={count === 0} className={chip(count === 0)}>Everything</button>
            {groups.map((group) => {
              const on = focus.groups.includes(group.key);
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
            const whole = focus.groups.includes(group.key);
            return <fieldset key={group.key} className="mb-5 last:mb-0">
              <legend className="eyebrow mb-2">{group.title}{whole && <span className="ml-2 normal-case tracking-normal text-muted">· whole group followed</span>}</legend>
              <div className="flex flex-wrap gap-1.5">{items.map((option) => {
                const on = whole || focus.slugs.includes(option.slug);
                const disabled = whole || (!on && full);
                return <label key={option.slug} className={`${option.hue} ${chip(on, disabled)}`}>
                  <input type="checkbox" checked={on} disabled={disabled} onChange={() => toggleName(option.slug)} className="sr-only"/>
                  <span aria-hidden className={`hue-dot size-2 rounded-full ${on ? "" : "opacity-50"}`}/>{option.name}
                </label>;
              })}</div>
            </fieldset>;
          })}
        </div>
        <div className="flex items-center justify-between gap-3 border-t hairline px-6 py-4">
          <p className="meta" aria-live="polite">{summary}</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => dialog.current?.close()} className="pill !py-1.5 text-muted hover:text-ink">Cancel</button>
            <button type="submit" className="pill pill-active !py-1.5">Save</button>
          </div>
        </div>
      </form>
    </dialog>
  </>;
}
