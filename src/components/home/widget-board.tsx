"use client";

import {useRouter} from "next/navigation";
import {useEffect, useLayoutEffect, useRef, useState, useTransition, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode} from "react";
import {
  BOARD_COOKIE, addItem, availableWidgets, defaultBoard, moveItem, removeItem, serializeBoard, widgetDef,
  type BoardItem, type WidgetId,
} from "@/lib/frontier/widgets";

const DRAG_DISTANCE = 6; // pixels a mouse or pen moves before a press becomes a drag
const HOLD_MS = 280; // how long a finger rests before a press becomes a drag, so swipes still scroll
const SWAP_PAUSE_MS = 220; // ignore new swaps while tiles slide into place

function saveBoard(items: readonly BoardItem[]) {
  document.cookie = `${BOARD_COOKIE}=${serializeBoard(items)}; Path=/; Max-Age=31536000; SameSite=Lax${window.location.protocol === "https:" ? "; Secure" : ""}`;
}

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type Press = {id: WidgetId; pointerId: number; x: number; y: number; touch: boolean; timer: number | null};

// The home page's widgets, as equal square tiles. Any tile can be dragged at any time: a mouse or pen drags
// as soon as it moves; a finger holds briefly first so a swipe still scrolls the page. A click that did not
// drag still opens the tile. Each tile also has a grip that moves it with the arrow keys. Customize adds and
// removes widgets. Every change is saved to a first-party cookie.
export function WidgetBoard({initial, nodes}: {initial: BoardItem[]; nodes: Partial<Record<WidgetId, ReactNode>>}) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [editing, setEditing] = useState(false);
  const [dragging, setDragging] = useState<WidgetId | null>(null);
  const [moved, setMoved] = useState<WidgetId | null>(null);
  const [refreshing, startRefresh] = useTransition();
  const press = useRef<Press | null>(null);
  const drag = useRef<{id: WidgetId; lastOver: WidgetId | null; swappedAt: number} | null>(null);
  const swallowClick = useRef(false);
  const grid = useRef<HTMLDivElement>(null);
  const rects = useRef(new Map<string, DOMRect>());
  const saved = useRef(serializeBoard(initial));

  useEffect(() => {
    const value = serializeBoard(items);
    if (value !== saved.current) { saveBoard(items); saved.current = value; }
  }, [items]);

  // Slide tiles from where they were to where they are now (FLIP), so a reorder reads as movement.
  useLayoutEffect(() => {
    const tiles = grid.current?.querySelectorAll<HTMLElement>("[data-widget-id]") ?? [];
    const animate = !reducedMotion();
    const next = new Map<string, DOMRect>();
    tiles.forEach((tile) => {
      const id = tile.dataset.widgetId!;
      const now = tile.getBoundingClientRect();
      next.set(id, now);
      const before = rects.current.get(id);
      if (!animate || !before) return;
      const dx = before.left - now.left, dy = before.top - now.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      tile.animate([{transform: `translate(${dx}px, ${dy}px)`}, {transform: "translate(0, 0)"}], {duration: 200, easing: "cubic-bezier(.2,.7,.3,1)"});
    });
    rects.current = next;
  }, [items]);

  // Once a finger drag has started, stop the page from scrolling under it.
  useEffect(() => {
    const el = grid.current;
    if (!el) return;
    const block = (event: TouchEvent) => { if (drag.current) event.preventDefault(); };
    el.addEventListener("touchmove", block, {passive: false});
    return () => el.removeEventListener("touchmove", block);
  }, []);

  const commit = (next: BoardItem[]) => {
    setItems(next);
    // A widget the server has not rendered yet needs a fresh render with the new cookie.
    if (next.some((item) => !nodes[item.id])) { saveBoard(next); saved.current = serializeBoard(next); startRefresh(() => router.refresh()); }
  };

  const focusHandle = (id: WidgetId) => requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-handle-for="${id}"]`)?.focus());

  const onHandleKey = (event: KeyboardEvent, id: WidgetId) => {
    const step = event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : 0;
    if (!step) return;
    event.preventDefault();
    setItems((prev) => moveItem(prev, id, prev.findIndex((item) => item.id === id) + step));
    setMoved(id);
    focusHandle(id);
  };

  // Window listeners rather than pointer capture: tiles move in the page while a drag is under way.
  const onPointerDown = (event: PointerEvent<HTMLDivElement>, id: WidgetId) => {
    if (event.button !== 0 || press.current || drag.current) return;
    const target = event.target as HTMLElement;
    if (target.closest("input, textarea, select, [data-no-drag]")) return;
    const touch = event.pointerType === "touch";
    if (!touch) event.preventDefault(); // no text selection or native link drag while the mouse moves
    const current: Press = {id, pointerId: event.pointerId, x: event.clientX, y: event.clientY, touch, timer: null};
    press.current = current;

    const begin = () => {
      drag.current = {id, lastOver: null, swappedAt: 0};
      swallowClick.current = true;
      setDragging(id);
      if (touch) navigator.vibrate?.(8);
    };
    if (touch) current.timer = window.setTimeout(begin, HOLD_MS);

    const move = (e: globalThis.PointerEvent) => {
      if (e.pointerId !== current.pointerId) return;
      if (!drag.current) {
        const far = Math.hypot(e.clientX - current.x, e.clientY - current.y) > DRAG_DISTANCE;
        if (!far) return;
        if (touch) { end(); return; } // the finger moved before the hold: let the page scroll
        begin();
      }
      const active = drag.current!;
      if (e.clientY < 72) window.scrollBy(0, -14); else if (e.clientY > window.innerHeight - 72) window.scrollBy(0, 14);
      const over = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-widget-id]")?.dataset.widgetId as WidgetId | undefined;
      if (!over || over === active.id) { active.lastOver = null; return; }
      const now = performance.now();
      if (over === active.lastOver || now - active.swappedAt < SWAP_PAUSE_MS) return;
      active.lastOver = over;
      active.swappedAt = now;
      setItems((prev) => moveItem(prev, active.id, prev.findIndex((item) => item.id === over)));
    };
    const end = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      if (current.timer !== null) window.clearTimeout(current.timer);
      press.current = null;
      if (drag.current) {
        drag.current = null;
        setDragging(null);
        setMoved(id);
        // A click follows pointerup on the same element; forget the swallow if none comes.
        window.setTimeout(() => { swallowClick.current = false; }, 0);
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  const onClickCapture = (event: MouseEvent) => {
    if (!swallowClick.current) return;
    swallowClick.current = false;
    event.preventDefault();
    event.stopPropagation();
  };

  const available = availableWidgets(items);
  const movedAt = moved ? items.findIndex((item) => item.id === moved) : -1;
  const announcement = moved && movedAt >= 0 ? `${widgetDef(moved).title} is at position ${movedAt + 1} of ${items.length}.` : "";

  return <>
    <div className="flex flex-wrap items-center justify-between gap-3 px-1 pt-1">
      <p className="eyebrow">{editing ? "Editing your board" : <>Your board <span className="normal-case tracking-normal text-muted max-sm:hidden">· drag tiles to rearrange</span></>}</p>
      <div className="flex items-center gap-2">
        {editing && <button type="button" onClick={() => commit(defaultBoard())} className="pill cursor-pointer text-muted">Reset</button>}
        <button type="button" onClick={() => setEditing((on) => !on)} aria-pressed={editing} className={`pill cursor-pointer ${editing ? "pill-active" : ""}`}>
          {editing ? "Done" : <><svg aria-hidden viewBox="0 0 16 16" className="h-3.5 w-3.5 fill-current"><path d="M7 2h2v5h5v2H9v5H7V9H2V7h5z"/></svg>Add or remove</>}
        </button>
      </div>
    </div>

    {editing && <section aria-labelledby="board-help" className="card grid gap-4 p-5 md:grid-cols-[1fr_2fr] md:p-6">
      <div>
        <h2 id="board-help" className="text-base tracking-[-.01em]">Make this page yours</h2>
        <p className="mt-1.5 text-[13px] leading-5 text-muted">Drag any tile to move it, or focus its grip and use the arrow keys. Remove tiles with ×, and add others here. Your layout is saved in this browser.</p>
      </div>
      <div>
        <p className="eyebrow">Add a widget</p>
        {available.length === 0 ? <p className="mt-2 text-[13px] text-muted">Every widget is on your board.</p>
          : <ul className="mt-2 grid gap-2 sm:grid-cols-2">{available.map((widget) => <li key={widget.id}>
            <button type="button" onClick={() => commit(addItem(items, widget.id))} className="subcard flex h-full w-full cursor-pointer items-start gap-3 p-3 text-left hover:bg-chip">
              <span aria-hidden className="mono mt-px text-[15px] leading-none">+</span>
              <span><span className="block text-[13px]">{widget.title}</span><span className="mt-0.5 block text-[12px] leading-4 text-muted">{widget.description}</span></span>
            </button>
          </li>)}</ul>}
      </div>
    </section>}

    <p aria-live="polite" className="sr-only">{announcement}</p>

    {items.length === 0 && <p className="card p-8 text-center text-sm text-muted">Your board is empty. Choose Add or remove to add widgets, or Reset to start again.</p>}

    <div ref={grid} className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 min-[1900px]:grid-cols-5">
      {items.map((item) => {
        const def = widgetDef(item.id);
        const node = nodes[item.id];
        const lifted = dragging === item.id;
        return <div key={item.id} data-widget-id={item.id}
          onPointerDown={(event) => onPointerDown(event, item.id)} onClickCapture={onClickCapture} onDragStart={(event) => event.preventDefault()}
          onContextMenu={(event) => { if (press.current?.touch || drag.current) event.preventDefault(); }}
          className={`tile group/tile @container relative aspect-square min-w-0 rounded-[20px] ${lifted ? "tile-lifted z-10 cursor-grabbing" : ""}`}>
          <div inert={editing} className="h-full *:h-full">
            {node ?? <div className="card grid place-items-center p-6 text-[13px] text-muted">{refreshing ? `Loading ${def.title}…` : `${def.title} is unavailable.`}</div>}
          </div>
          <div className={`absolute top-3 right-3 z-10 flex items-center gap-0.5 rounded-[11px] bg-[var(--canvas)]/85 p-0.5 text-[var(--ink)] shadow-[inset_0_0_0_1px_var(--line)] backdrop-blur transition-opacity
            ${editing || lifted ? "opacity-100" : "opacity-0 group-hover/tile:opacity-100 focus-within:opacity-100 [@media(hover:none)]:opacity-70"}`}>
            <button type="button" data-handle-for={item.id} aria-label={`Move ${def.title}. Use the arrow keys, or drag the tile.`} title="Drag to move"
              onKeyDown={(event) => onHandleKey(event, item.id)}
              className={`grid h-7 w-7 touch-none place-items-center rounded-[9px] hover:bg-[var(--raised)] ${lifted ? "cursor-grabbing" : "cursor-grab"}`}>
              <svg aria-hidden viewBox="0 0 12 16" className="h-3.5 w-2.5 fill-current"><circle cx="3" cy="3" r="1.4"/><circle cx="9" cy="3" r="1.4"/><circle cx="3" cy="8" r="1.4"/><circle cx="9" cy="8" r="1.4"/><circle cx="3" cy="13" r="1.4"/><circle cx="9" cy="13" r="1.4"/></svg>
            </button>
            {editing && <button type="button" data-no-drag onClick={() => setItems((prev) => removeItem(prev, item.id))} aria-label={`Remove ${def.title}`} title="Remove"
              className="grid h-7 w-7 cursor-pointer place-items-center rounded-[9px] hover:bg-[var(--raised)]">
              <svg aria-hidden viewBox="0 0 16 16" className="h-3 w-3 stroke-current" strokeWidth="1.8" strokeLinecap="round"><path d="M4 4l8 8M12 4l-8 8"/></svg>
            </button>}
          </div>
        </div>;
      })}
    </div>
  </>;
}
