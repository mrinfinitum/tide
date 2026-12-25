"use client";

import {useRouter} from "next/navigation";
import {useEffect, useLayoutEffect, useRef, useState, useTransition, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode} from "react";
import {
  BOARD_COOKIE, addItem, availableWidgets, defaultBoard, moveItem, removeItem, resizeItem, serializeBoard, widgetDef,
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
type Drag = {id: WidgetId; lastOver: WidgetId | null; swappedAt: number; grabX: number; grabY: number; x: number; y: number};

const tileEl = (grid: HTMLElement | null, id: WidgetId) => grid?.querySelector<HTMLElement>(`[data-widget-id="${id}"]`) ?? null;
const bodyEl = (tile: HTMLElement | null) => tile?.querySelector<HTMLElement>(":scope > [data-tile-body]") ?? null;
const gridCols = (grid: HTMLElement | null) => (grid ? Number(getComputedStyle(grid).getPropertyValue("--cols")) || 1 : 1);

// The home page's widgets, as rounded tiles one square tall and one to four squares wide. Any tile can be
// dragged at any time: a mouse or pen drags as soon as it moves; a finger holds briefly first so a swipe still
// scrolls the page. The tile follows the pointer and the slot it will land in shows as an outline. A click that
// did not drag still opens the tile. The corner grip widens or narrows a tile (drag it, or use the arrow keys);
// the top grip moves it with the arrow keys. Add or remove changes which widgets are on the board. Every change
// is saved to a first-party cookie.
export function WidgetBoard({initial, nodes}: {initial: BoardItem[]; nodes: Partial<Record<WidgetId, ReactNode>>}) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [editing, setEditing] = useState(false);
  const [dragging, setDragging] = useState<WidgetId | null>(null);
  const [resizing, setResizing] = useState<WidgetId | null>(null);
  const [menu, setMenu] = useState<{id: WidgetId; x: number | null; y: number | null} | null>(null);
  const [cols, setCols] = useState(3);
  const [status, setStatus] = useState("");
  const [refreshing, startRefresh] = useTransition();
  const press = useRef<Press | null>(null);
  const drag = useRef<Drag | null>(null);
  const swallowClick = useRef(false);
  const grid = useRef<HTMLDivElement>(null);
  const rects = useRef(new Map<string, DOMRect>());
  const saved = useRef(serializeBoard(initial));
  const latest = useRef(items); // the board as of the last render, for handlers that outlive it

  useEffect(() => {
    latest.current = items;
    const value = serializeBoard(items);
    if (value !== saved.current) { saveBoard(items); saved.current = value; }
  }, [items]);

  // How many columns the grid has at this width; tiles wider than that show at the full width.
  useEffect(() => {
    const el = grid.current;
    if (!el) return;
    const read = () => setCols(gridCols(el));
    read();
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // The card menu closes on Escape or a press anywhere outside it.
  useEffect(() => {
    if (!menu) return;
    const onDown = (event: globalThis.PointerEvent) => {
      if (!(event.target as HTMLElement).closest("[data-card-menu], [data-menu-for]")) setMenu(null);
    };
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const id = menu.id;
      setMenu(null);
      requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-menu-for="${id}"]`)?.focus());
    };
    window.addEventListener("pointerdown", onDown, true);
    window.addEventListener("keydown", onKey);
    requestAnimationFrame(() => document.querySelector<HTMLElement>("[data-card-menu] [aria-checked=true]")?.focus());
    return () => { window.removeEventListener("pointerdown", onDown, true); window.removeEventListener("keydown", onKey); };
  }, [menu]);

  // Right-click a card for its menu, opened where the pointer is.
  const openMenuAt = (event: MouseEvent<HTMLDivElement>, id: WidgetId) => {
    if (press.current?.touch || drag.current) { event.preventDefault(); return; }
    if ((event.target as HTMLElement).closest("input, textarea, select")) return;
    event.preventDefault();
    const rect = event.currentTarget.getBoundingClientRect();
    setMenu({id, x: Math.max(8, Math.min(rect.width - 232, event.clientX - rect.left)), y: Math.max(8, Math.min(rect.height - 150, event.clientY - rect.top))});
  };

  const onMenuKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
    const options = [...event.currentTarget.querySelectorAll<HTMLElement>("[role^=menuitem]:not([aria-disabled=true])")];
    const at = options.indexOf(document.activeElement as HTMLElement);
    const next = event.key === "Home" ? 0 : event.key === "End" ? options.length - 1
      : (at + (event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 1) + options.length) % options.length;
    event.preventDefault();
    options[next]?.focus();
  };

  // Keep the dragged tile under the pointer: its slot may have moved in the grid since the last frame.
  const follow = () => {
    const active = drag.current;
    const tile = tileEl(grid.current, active?.id as WidgetId);
    const body = bodyEl(tile);
    if (!active || !tile || !body) return;
    const slot = tile.getBoundingClientRect();
    const lift = reducedMotion() ? "" : " scale(1.02)";
    body.style.transform = `translate(${active.x - active.grabX - slot.left}px, ${active.y - active.grabY - slot.top}px)${lift}`;
  };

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
      if (!animate || !before || id === drag.current?.id) return; // the dragged tile follows the pointer instead
      const dx = before.left - now.left, dy = before.top - now.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      tile.animate([{transform: `translate(${dx}px, ${dy}px)`}, {transform: "translate(0, 0)"}], {duration: 200, easing: "cubic-bezier(.2,.7,.3,1)"});
    });
    rects.current = next;
    follow();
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

  const announceMove = (list: readonly BoardItem[], id: WidgetId) =>
    setStatus(`${widgetDef(id).title} is at position ${list.findIndex((item) => item.id === id) + 1} of ${list.length}.`);
  const announceWidth = (id: WidgetId, span: number) =>
    setStatus(`${widgetDef(id).title} is ${span === 1 ? "one square" : `${span} squares`} wide.`);

  const onHandleKey = (event: KeyboardEvent, id: WidgetId) => {
    const step = event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = moveItem(items, id, items.findIndex((item) => item.id === id) + step);
    setItems(next);
    announceMove(next, id);
    focusHandle(id);
  };

  const shownSpan = (item: BoardItem) => Math.min(item.span, cols);

  const setWidth = (id: WidgetId, span: number) => {
    const max = gridCols(grid.current);
    const value = Math.max(1, Math.min(max, span));
    const item = items.find((entry) => entry.id === id);
    if (!item || Math.min(item.span, max) === value) return;
    setItems((prev) => resizeItem(prev, id, value));
    announceWidth(id, value);
  };

  const onWidthKey = (event: KeyboardEvent, item: BoardItem) => {
    const step = event.key === "ArrowLeft" || event.key === "ArrowDown" ? -1 : event.key === "ArrowRight" || event.key === "ArrowUp" ? 1 : 0;
    if (!step) return;
    event.preventDefault();
    setWidth(item.id, shownSpan(item) + step);
  };

  // Drag the corner grip sideways: the tile snaps to however many columns the pointer covers.
  const onResizeDown = (event: PointerEvent<HTMLButtonElement>, id: WidgetId) => {
    if (event.button !== 0 || press.current || drag.current) return;
    event.preventDefault();
    event.stopPropagation();
    const pointerId = event.pointerId;
    let current: number = items.find((entry) => entry.id === id)?.span ?? 1;
    setResizing(id);
    document.documentElement.classList.add("board-resizing");
    const move = (e: globalThis.PointerEvent) => {
      if (e.pointerId !== pointerId || !grid.current) return;
      const tile = tileEl(grid.current, id);
      if (!tile) return;
      const style = getComputedStyle(grid.current);
      const max = gridCols(grid.current), gap = parseFloat(style.columnGap) || 0;
      const column = (grid.current.getBoundingClientRect().width - (max - 1) * gap) / max;
      const reach = e.clientX - tile.getBoundingClientRect().left;
      const span = Math.max(1, Math.min(max, Math.round((reach + gap) / (column + gap))));
      if (Math.min(current, max) === span) return;
      current = span;
      setItems((prev) => resizeItem(prev, id, span));
      announceWidth(id, span);
    };
    const end = (e: globalThis.PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      document.documentElement.classList.remove("board-resizing");
      setResizing(null);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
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
      const slot = tileEl(grid.current, id)?.getBoundingClientRect();
      drag.current = {id, lastOver: null, swappedAt: 0, grabX: current.x - (slot?.left ?? 0), grabY: current.y - (slot?.top ?? 0), x: current.x, y: current.y};
      swallowClick.current = true;
      document.documentElement.classList.add("board-dragging");
      window.addEventListener("scroll", follow, {passive: true});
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
      active.x = e.clientX;
      active.y = e.clientY;
      follow();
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
        window.removeEventListener("scroll", follow);
        document.documentElement.classList.remove("board-dragging");
        // Settle the tile into its slot from wherever the pointer let go of it.
        const body = bodyEl(tileEl(grid.current, id));
        if (body) {
          if (!reducedMotion()) {
            body.style.transition = "transform .22s cubic-bezier(.2,.7,.3,1)";
            body.addEventListener("transitionend", () => { body.style.transition = ""; }, {once: true});
          }
          body.style.transform = "";
        }
        setDragging(null);
        announceMove(latest.current, id);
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

  return <>
    <div className="flex flex-wrap items-center justify-between gap-3 px-1 pt-1">
      <p className="eyebrow">{editing ? "Editing your board" : <>Your board <span className="normal-case tracking-normal text-muted max-md:hidden">· drag to rearrange · ••• or right-click to resize</span></>}</p>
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
        <p className="mt-1.5 text-[13px] leading-5 text-muted">Drag any tile to move it. To make it one to four squares wide, open its ••• menu (or right-click it), or drag its right edge. With a keyboard, focus either grip and use the arrow keys. Remove tiles with ×, and add others here. Your layout is saved in this browser.</p>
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

    <p aria-live="polite" className="sr-only">{status}</p>

    {items.length === 0 && <p className="card p-8 text-center text-sm text-muted">Your board is empty. Choose Add or remove to add widgets, or Reset to start again.</p>}

    <div className="board-wrap"><div ref={grid} className="board">
      {items.map((item) => {
        const def = widgetDef(item.id);
        const node = nodes[item.id];
        const lifted = dragging === item.id;
        const sizing = resizing === item.id;
        const menuOpen = menu?.id === item.id;
        const span = shownSpan(item);
        return <div key={item.id} data-widget-id={item.id} data-span={item.span}
          onPointerDown={(event) => onPointerDown(event, item.id)} onClickCapture={onClickCapture} onDragStart={(event) => event.preventDefault()}
          onContextMenu={(event) => openMenuAt(event, item.id)}
          className={`tile group/tile relative min-w-0 rounded-[20px] ${lifted ? "tile-lifted z-20" : ""} ${sizing ? "tile-sizing z-10" : ""}`}>
          <div data-tile-body="" className="tile-body relative h-full rounded-[20px]">
          <div inert={editing} className="h-full *:h-full">
            {node ?? <div className="card grid place-items-center p-6 text-[13px] text-muted">{refreshing ? `Loading ${def.title}…` : `${def.title} is unavailable.`}</div>}
          </div>
          <div className={`absolute top-3 right-3 z-10 flex items-center gap-0.5 rounded-[11px] bg-[var(--canvas)]/85 p-0.5 text-[var(--ink)] shadow-[inset_0_0_0_1px_var(--line)] backdrop-blur transition-opacity
            ${editing || lifted || sizing || menuOpen ? "opacity-100" : "opacity-0 group-hover/tile:opacity-100 focus-within:opacity-100 [@media(hover:none)]:opacity-70"}`}>
            <button type="button" data-handle-for={item.id} aria-label={`Move ${def.title}. Use the arrow keys, or drag the tile.`} title="Drag to move"
              onKeyDown={(event) => onHandleKey(event, item.id)}
              className={`grid h-7 w-7 touch-none place-items-center rounded-[9px] hover:bg-[var(--raised)] ${lifted ? "cursor-grabbing" : "cursor-grab"}`}>
              <svg aria-hidden viewBox="0 0 12 16" className="h-3.5 w-2.5 fill-current"><circle cx="3" cy="3" r="1.4"/><circle cx="9" cy="3" r="1.4"/><circle cx="3" cy="8" r="1.4"/><circle cx="9" cy="8" r="1.4"/><circle cx="3" cy="13" r="1.4"/><circle cx="9" cy="13" r="1.4"/></svg>
            </button>
            <button type="button" data-no-drag="" data-menu-for={item.id} aria-haspopup="menu" aria-expanded={menuOpen} aria-label={`Options for ${def.title}: width and remove`} title="Width and more"
              onClick={() => setMenu(menuOpen ? null : {id: item.id, x: null, y: null})}
              className={`grid h-7 w-7 cursor-pointer place-items-center rounded-[9px] hover:bg-[var(--raised)] ${menuOpen ? "bg-[var(--raised)]" : ""}`}>
              <svg aria-hidden viewBox="0 0 16 16" className="h-3.5 w-3.5 fill-current"><circle cx="3" cy="8" r="1.5"/><circle cx="8" cy="8" r="1.5"/><circle cx="13" cy="8" r="1.5"/></svg>
            </button>
            {editing && <button type="button" data-no-drag onClick={() => setItems((prev) => removeItem(prev, item.id))} aria-label={`Remove ${def.title}`} title="Remove"
              className="grid h-7 w-7 cursor-pointer place-items-center rounded-[9px] hover:bg-[var(--raised)]">
              <svg aria-hidden viewBox="0 0 16 16" className="h-3 w-3 stroke-current" strokeWidth="1.8" strokeLinecap="round"><path d="M4 4l8 8M12 4l-8 8"/></svg>
            </button>}
          </div>
          {cols > 1 && <button type="button" data-no-drag="" title={`Drag to resize · ${span} of ${cols} wide`}
            aria-label={`Width of ${def.title}: ${span === 1 ? "one square" : `${span} squares`}. Use the left and right arrow keys, or drag.`}
            onPointerDown={(event) => onResizeDown(event, item.id)} onKeyDown={(event) => onWidthKey(event, item)}
            className={`resize-edge group/edge absolute top-5 right-0 bottom-5 z-10 flex w-4 cursor-ew-resize touch-none items-center justify-center ${sizing ? "is-sizing" : ""}`}>
            <span aria-hidden className={`block h-12 w-[5px] rounded-full bg-[var(--ink)] shadow-[0_0_0_2px_var(--canvas)] transition-[opacity,height]
              ${sizing ? "h-20 opacity-90" : editing ? "opacity-45" : "opacity-0 group-hover/tile:opacity-45 group-hover/edge:h-16 group-hover/edge:opacity-90 group-focus-visible/edge:opacity-90"}`}/>
          </button>}
          {menuOpen && <div data-card-menu="" data-no-drag="" role="menu" aria-label={`${def.title} options`} onKeyDown={onMenuKey}
            style={menu.x === null ? undefined : {left: menu.x, top: menu.y ?? 0}}
            className={`absolute z-30 w-[224px] rounded-[14px] bg-[var(--raised)] p-2 text-[var(--ink)] shadow-[0_18px_40px_rgba(0,0,0,.35),inset_0_0_0_1px_var(--line)] ${menu.x === null ? "top-12 right-3" : ""}`}>
            <p className="px-2 pt-1 pb-2 text-[12px] font-medium text-muted">Width</p>
            <div className="grid grid-cols-4 gap-1">
              {([1, 2, 3, 4] as const).map((n) => {
                const fits = n <= cols, chosen = span === n;
                return <button key={n} type="button" role="menuitemradio" aria-checked={chosen} aria-disabled={!fits}
                  aria-label={`${n === 1 ? "One square" : `${n} squares`} wide${fits ? "" : " (needs a wider screen)"}`} title={fits ? `${n} wide` : "Needs a wider screen"}
                  onClick={() => { if (!fits) return; setWidth(item.id, n); setMenu(null); }}
                  className={`flex flex-col items-center gap-1.5 rounded-[10px] px-1 pt-2 pb-1.5 text-[11px] ${chosen ? "bg-[var(--chip)] text-[var(--ink)]" : "text-muted"}
                    ${fits ? "cursor-pointer hover:bg-[var(--chip)] hover:text-[var(--ink)]" : "cursor-not-allowed opacity-35"}`}>
                  <span aria-hidden className="flex h-4 items-center gap-[2px]">
                    {Array.from({length: n}, (_, i) => <span key={i} className={`block h-[9px] w-[9px] rounded-[2.5px] ${chosen ? "bg-[var(--ink)]" : "bg-current opacity-70"}`}/>)}
                  </span>
                  {n}×
                </button>;
              })}
            </div>
            <div className="my-2 h-px bg-[var(--line)]"/>
            <button type="button" role="menuitem" onClick={() => { setItems((prev) => removeItem(prev, item.id)); setMenu(null); }}
              className="w-full cursor-pointer rounded-[10px] px-2 py-1.5 text-left text-[13px] hover:bg-[var(--chip)]">Remove from board</button>
          </div>}
          </div>
        </div>;
      })}
    </div></div>
  </>;
}
