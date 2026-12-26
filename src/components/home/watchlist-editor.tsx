"use client";

import {useRouter} from "next/navigation";
import {useId, useMemo, useRef, useState} from "react";
import {syncPreference} from "@/lib/account/sync-client";
import {MAX_WATCH, WATCH_COOKIE, serializeWatchlist} from "@/lib/frontier/watchlist";

export type WatchOption = {slug: string; name: string; group: string; groupTitle: string; hue: string};

function saveWatchlist(slugs: readonly string[]) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  const value = serializeWatchlist(slugs);
  document.cookie = `${WATCH_COOKIE}=${value}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
  syncPreference("watch", value);
}

/** The watchlist card's "Choose names" button and dialog. Saving writes the cookie and re-renders the board. */
export function WatchlistEditor({initial, options, label = "Edit"}: {initial: readonly string[]; options: readonly WatchOption[]; label?: string}) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [chosen, setChosen] = useState<string[]>([...initial]);
  const [query, setQuery] = useState("");
  const titleId = useId();
  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const byGroup = new Map<string, {title: string; items: WatchOption[]}>();
    for (const option of options) {
      if (q && !option.name.toLowerCase().includes(q)) continue;
      if (!byGroup.has(option.group)) byGroup.set(option.group, {title: option.groupTitle, items: []});
      byGroup.get(option.group)!.items.push(option);
    }
    return [...byGroup.entries()];
  }, [options, query]);

  const open = () => { setChosen([...initial]); setQuery(""); dialog.current?.showModal(); };
  const toggle = (slug: string) => setChosen((list) => list.includes(slug) ? list.filter((s) => s !== slug) : list.length >= MAX_WATCH ? list : [...list, slug]);
  const save = () => { saveWatchlist(chosen); dialog.current?.close(); router.refresh(); };

  return <>
    <button type="button" data-no-drag="" onClick={open} className="pill shrink-0 !py-1 !text-[12px] text-muted hover:text-ink">{label}</button>
    <dialog ref={dialog} data-no-drag="" aria-labelledby={titleId} className="m-auto w-[min(36rem,calc(100vw-2rem))] max-h-[min(44rem,calc(100dvh-2rem))] rounded-[20px] border hairline bg-[var(--surface)] p-0 text-ink shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm">
      <form method="dialog" onSubmit={(event) => { event.preventDefault(); save(); }} className="flex max-h-[inherit] flex-col">
        <div className="border-b hairline px-6 pt-6 pb-4">
          <h2 id={titleId} className="text-lg tracking-[-.02em]">Your watchlist</h2>
          <p className="mt-1 text-[13px] text-muted">Choose up to {MAX_WATCH} people, companies, models, crypto or robots to follow. Saved in this browser only.</p>
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search names" aria-label="Search names" className="mt-4 w-full rounded-full border hairline bg-[var(--raised)] px-4 py-2 text-[14px] outline-none placeholder:text-muted focus:border-[var(--ink)]"/>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
          {groups.length === 0 && <p className="text-[14px] text-muted">No tracked name matches “{query}”.</p>}
          {groups.map(([key, group]) => <fieldset key={key} className="mb-5 last:mb-0">
            <legend className="eyebrow mb-2">{group.title}</legend>
            <div className="flex flex-wrap gap-1.5">{group.items.map((option) => {
              const on = chosen.includes(option.slug);
              const full = !on && chosen.length >= MAX_WATCH;
              return <label key={option.slug} className={`${option.hue} inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-[13px] transition-colors ${on ? "border-[var(--ink)] bg-[var(--raised)]" : "hairline text-muted hover:text-ink"} ${full ? "cursor-not-allowed opacity-40" : ""}`}>
                <input type="checkbox" checked={on} disabled={full} onChange={() => toggle(option.slug)} className="sr-only"/>
                <span aria-hidden className={`hue-dot size-2 rounded-full ${on ? "" : "opacity-50"}`}/>{option.name}
              </label>;
            })}</div>
          </fieldset>)}
        </div>
        <div className="flex items-center justify-between gap-3 border-t hairline px-6 py-4">
          <p className="meta" aria-live="polite">{chosen.length} of {MAX_WATCH} chosen</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => dialog.current?.close()} className="pill !py-1.5 text-muted hover:text-ink">Cancel</button>
            <button type="submit" className="pill pill-active !py-1.5">Save</button>
          </div>
        </div>
      </form>
    </dialog>
  </>;
}
