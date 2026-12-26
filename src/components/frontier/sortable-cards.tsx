"use client";

import {useEffect, useRef, useState, type KeyboardEvent, type ReactNode} from "react";
import {useDragReorder} from "@/components/dnd/use-drag-reorder";
import {syncPreference} from "@/lib/account/sync-client";
import {TRACKER_ORDER_COOKIE, moveBefore, moveBy, withGroupOrder} from "@/lib/frontier/tracker-order";

function readCookie(name: string) {
  return document.cookie.split("; ").find((part) => part.startsWith(`${name}=`))?.slice(name.length + 1);
}

function saveOrder(group: string, slugs: readonly string[] | null) {
  const value = withGroupOrder(readCookie(TRACKER_ORDER_COOKIE), group, slugs);
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = value
    ? `${TRACKER_ORDER_COOKIE}=${value}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`
    : `${TRACKER_ORDER_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
  syncPreference("tracker", value || null);
}

/**
 * One tracker group's cards, in the visitor's order. Drag a card to move it (a finger holds briefly first),
 * or focus its grip and use the arrow keys. The order is saved per group in a first-party cookie; Reset
 * returns to the default (most mentioned first).
 */
export function SortableCards({group, title, initial, defaultOrder, names, cards}: {
  group: string; title: string; initial: string[]; defaultOrder: string[];
  names: Record<string, string>; cards: Record<string, ReactNode>;
}) {
  const [order, setOrder] = useState(initial);
  const [status, setStatus] = useState("");
  const latest = useRef(order);
  const saved = useRef(initial.join("."));
  const customized = order.join(".") !== defaultOrder.join(".");

  useEffect(() => {
    latest.current = order;
    const value = order.join(".");
    if (value === saved.current) return;
    saved.current = value;
    saveOrder(group, value === defaultOrder.join(".") ? null : order);
  }, [order, group, defaultOrder]);

  const announce = (list: readonly string[], slug: string) =>
    setStatus(`${names[slug] ?? slug} is at position ${list.indexOf(slug) + 1} of ${list.length} in ${title}.`);

  const {grid, dragging, onPointerDown, onClickCapture} = useDragReorder({
    attr: "data-sort-id",
    order,
    move: (slug, over) => setOrder((prev) => moveBefore(prev, slug, over)),
    onDrop: (slug) => announce(latest.current, slug),
  });

  const onGripKey = (event: KeyboardEvent, slug: string) => {
    const step = event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = moveBy(order, slug, step);
    setOrder(next);
    announce(next, slug);
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-grip-for="${slug}"]`)?.focus());
  };

  return <>
    <div className="mt-3 flex min-h-7 items-center justify-between gap-3 px-1">
      <p className="meta max-md:hidden">Drag cards to rearrange{customized ? " · your order is saved in this browser" : ""}</p>
      {customized && <button type="button" onClick={() => { setOrder(defaultOrder); setStatus(`${title} is back in the default order.`); }} className="pill cursor-pointer !py-1 !text-[12px] text-muted">Reset order</button>}
    </div>
    <p aria-live="polite" className="sr-only">{status}</p>
    <div ref={grid} className="mt-2 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
      {order.map((slug) => {
        const lifted = dragging === slug;
        return <div key={slug} data-sort-id={slug} onPointerDown={(event) => onPointerDown(event, slug)} onClickCapture={onClickCapture}
          onDragStart={(event) => event.preventDefault()}
          className={`group/card relative min-w-0 rounded-[20px] ${lifted ? "tile-lifted z-20" : ""}`}>
          <div data-tile-body="" className="tile-body relative h-full rounded-[20px] *:h-full">
            {cards[slug]}
            <button type="button" data-grip-for={slug} aria-label={`Move ${names[slug] ?? slug}. Use the arrow keys, or drag the card.`} title="Drag to move"
              onKeyDown={(event) => onGripKey(event, slug)}
              className={`absolute top-1.5 left-1/2 grid !h-5 w-10 -translate-x-1/2 touch-none place-items-center rounded-[9px] bg-[var(--canvas)]/85 text-[var(--ink)] shadow-[inset_0_0_0_1px_var(--line)] backdrop-blur transition-opacity
                ${lifted ? "cursor-grabbing opacity-100" : "cursor-grab opacity-0 group-hover/card:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-60"}`}>
              <svg aria-hidden viewBox="0 0 16 8" className="h-2 w-4 fill-current"><circle cx="2" cy="2" r="1.3"/><circle cx="8" cy="2" r="1.3"/><circle cx="14" cy="2" r="1.3"/><circle cx="2" cy="6" r="1.3"/><circle cx="8" cy="6" r="1.3"/><circle cx="14" cy="6" r="1.3"/></svg>
            </button>
          </div>
        </div>;
      })}
    </div>
  </>;
}
