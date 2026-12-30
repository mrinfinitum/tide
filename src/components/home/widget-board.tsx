"use client";

import {useRouter} from "next/navigation";
import {useEffect, useRef, useState, useTransition, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode} from "react";
import {useDragReorder} from "@/components/dnd/use-drag-reorder";
import {signedInHint, syncPreference} from "@/lib/account/sync-client";
import {SIGN_IN_TIP_COOKIE, SIGN_IN_TIP_MAX_AGE, shouldShowSignInTip, signInTipDismissed} from "@/lib/account/sign-in-tip";
import {TrackerEditor, saveTrackers, type TrackerGroupOption, type TrackerOption} from "@/components/home/tracker-editor";
import {MAX_TRACKERS, trackerTileId, type Tracker, type TrackerView} from "@/lib/frontier/trackers-cookie";
import {
  BOARD_COOKIE, addItem, availableWidgets, defaultBoard, isTrackerTile, moveItem, removeItem, resizeItem, serializeBoard, widgetDef,
  type BoardItem, type TileId,
  optimiseBoard,
} from "@/lib/frontier/widgets";

function saveBoard(items: readonly BoardItem[]) {
  const value = serializeBoard(items);
  document.cookie = `${BOARD_COOKIE}=${value}; Path=/; Max-Age=31536000; SameSite=Lax${window.location.protocol === "https:" ? "; Secure" : ""}`;
  syncPreference("board", value);
}

const tileEl = (grid: HTMLElement | null, id: TileId) => grid?.querySelector<HTMLElement>(`[data-widget-id="${id}"]`) ?? null;
const gridCols = (grid: HTMLElement | null) => (grid ? Number(getComputedStyle(grid).getPropertyValue("--cols")) || 1 : 1);

// The home page's widgets, as rounded tiles one square tall and one to four squares wide. Any tile can be
// dragged at any time: a mouse or pen drags as soon as it moves; a finger holds briefly first so a swipe still
// scrolls the page. The tile follows the pointer, its old slot shows as an outline and a glowing bar marks the gap it will land in; the others hold still until release. A click that
// did not drag still opens the tile. The corner grip widens or narrows a tile (drag it, or use the arrow keys);
// the top grip moves it with the arrow keys. Add or remove changes which widgets are on the board. Every change
// is saved to a first-party cookie.
// Adding a tile the server has not drawn yet refreshes the page, and the board is rebuilt (its key is its tile
// list). These live outside it so the rebuild keeps the editor open and the sign-in tip remembers what the board
// was when editing began and whether it has already shown on this page.
const kept = {editing: false, editStart: "", tipShown: false};

export type TrackerSetup = {trackers: Tracker[]; groups: TrackerGroupOption[]; options: TrackerOption[]};

export function WidgetBoard({initial, nodes, trackerSetup}: {initial: BoardItem[]; nodes: Partial<Record<string, ReactNode>>; trackerSetup: TrackerSetup}) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [editing, setEditingState] = useState(() => kept.editing);
  const setEditing = (on: boolean) => { kept.editing = on; setEditingState(on); };
  const [resizing, setResizing] = useState<TileId | null>(null);
  const [menu, setMenu] = useState<{id: TileId; x: number | null; y: number | null} | null>(null);
  const [cols, setCols] = useState(3);
  const [status, setStatus] = useState("");
  // Optimise keeps the board it replaced, so Undo can put it back until the board changes again.
  const [undo, setUndo] = useState<{before: BoardItem[]; after: string} | null>(null);
  const [refreshing, startRefresh] = useTransition();
  // After a change, a signed-out visitor is told once that signing in carries the board to their other devices.
  const [tip, setTip] = useState(false);
  const saved = useRef(serializeBoard(initial));
  const latest = useRef(items); // the board as of the last render, for handlers that outlive it
  // Nothing moves while a tile is dragged: a glowing bar marks the gap it will land in, and the board changes on release.
  const {grid, indicator, dragging: draggingId, onPointerDown, onClickCapture, busy, touchPressing} = useDragReorder({
    attr: "data-widget-id",
    order: items.map((item) => item.id),
    drop: (id, toIndex) => { const next = moveItem(latest.current, id as TileId, toIndex); setItems(next); announceMove(next, id as TileId); },
  });
  const dragging = draggingId as TileId | null;
  const {trackers} = trackerSetup;
  const titleOf = (id: TileId) => isTrackerTile(id) ? trackers.find((t) => trackerTileId(t.id) === id)?.name ?? "Tracker" : widgetDef(id).title;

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
  }, [grid]);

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
  const openMenuAt = (event: MouseEvent<HTMLDivElement>, id: TileId) => {
    if (touchPressing()) { event.preventDefault(); return; }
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

  const commit = (next: BoardItem[]) => {
    setItems(next);
    // A widget the server has not rendered yet needs a fresh render with the new cookie.
    if (next.some((item) => !nodes[item.id])) { saveBoard(next); saved.current = serializeBoard(next); startRefresh(() => router.refresh()); }
  };

  const trackerFor = (id: TileId) => isTrackerTile(id) ? trackers.find((t) => trackerTileId(t.id) === id) : undefined;
  // Tracker settings live in their own cookie; the server renders the tile again with them.
  const setTrackerView = (tracker: Tracker, view: TrackerView) => {
    saveTrackers(trackers.map((t) => t.id === tracker.id ? {...t, view} : t));
    setMenu(null);
    startRefresh(() => router.refresh());
  };
  const deleteTracker = (tracker: Tracker) => {
    saveTrackers(trackers.filter((t) => t.id !== tracker.id));
    const next = removeItem(items, trackerTileId(tracker.id));
    setItems(next);
    saveBoard(next);
    saved.current = serializeBoard(next);
    setMenu(null);
    startRefresh(() => router.refresh());
  };

  const focusHandle = (id: TileId) => requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-handle-for="${id}"]`)?.focus());

  const announceMove = (list: readonly BoardItem[], id: TileId) =>
    setStatus(`${titleOf(id)} is at position ${list.findIndex((item) => item.id === id) + 1} of ${list.length}.`);
  const announceWidth = (id: TileId, span: number) =>
    setStatus(`${titleOf(id)} is ${span === 1 ? "one square" : `${span} squares`} wide.`);

  const onHandleKey = (event: KeyboardEvent, id: TileId) => {
    const step = event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = moveItem(items, id, items.findIndex((item) => item.id === id) + step);
    setItems(next);
    announceMove(next, id);
    focusHandle(id);
  };

  const shownSpan = (item: BoardItem) => Math.min(item.span, cols);

  const setWidth = (id: TileId, span: number) => {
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
  const onResizeDown = (event: PointerEvent<HTMLButtonElement>, id: TileId) => {
    if (event.button !== 0 || busy()) return;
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

  const offerTip = (before: string, after: string) => {
    if (!shouldShowSignInTip({signedIn: signedInHint(), before, after, shown: kept.tipShown, dismissed: signInTipDismissed(document.cookie)})) return;
    kept.tipShown = true;
    setTip(true);
  };
  const dismissTip = () => {
    document.cookie = `${SIGN_IN_TIP_COOKIE}=later; Path=/; Max-Age=${SIGN_IN_TIP_MAX_AGE}; SameSite=Lax${window.location.protocol === "https:" ? "; Secure" : ""}`;
    setTip(false);
  };
  const toggleEditing = () => {
    if (!editing) { kept.editStart = serializeBoard(items); setTip(false); setEditing(true); return; }
    setEditing(false);
    offerTip(kept.editStart, serializeBoard(items));
  };

  const optimize = () => {
    // Packs for the columns on screen now, so every row is full at this width.
    const next = optimiseBoard(items, gridCols(grid.current));
    if (serializeBoard(next) === serializeBoard(items)) { setStatus("Your board is already in order: live tiles first, every row full."); return; }
    setUndo({before: items, after: serializeBoard(next)});
    setItems(next);
    offerTip(serializeBoard(items), serializeBoard(next));
    setStatus("Board optimized: live tiles first, every row full at this width. Undo puts it back.");
  };
  const canUndo = undo !== null && undo.after === serializeBoard(items);
  const undoOptimise = () => { if (!undo) return; setItems(undo.before); setUndo(null); setStatus("Board put back as it was."); };

  const available = availableWidgets(items);
  const offBoard = trackers.filter((tracker) => !items.some((item) => item.id === trackerTileId(tracker.id)));

  return <>
    <div className="flex flex-wrap items-center justify-between gap-3 px-1 pt-1">
      <p className="eyebrow">{editing ? "Editing your board" : <>Your board <span className="normal-case tracking-normal text-muted max-md:hidden">· drag to rearrange · ••• or right-click to resize</span></>}</p>
      <div className="flex items-center gap-2">
        {editing && <button type="button" onClick={() => commit(defaultBoard())} className="pill cursor-pointer text-muted">Reset</button>}
        {!editing && items.length > 1 && (canUndo
          ? <button type="button" onClick={undoOptimise} className="pill cursor-pointer">Undo</button>
          : <button type="button" onClick={optimize} title="Live tiles (your trackers, threat, news, markets) first and reference tiles such as the latest release last, with every row filled at this screen width. Tiles may widen or narrow to close gaps; nothing is removed. Undo puts it back." className="pill cursor-pointer">
              <svg aria-hidden viewBox="0 0 16 16" className="h-3.5 w-3.5 fill-current"><path d="M2 3h12v2H2zM2 7h8v2H2zM2 11h4v2H2z"/></svg>Optimise
            </button>)}
        <button type="button" onClick={toggleEditing} aria-pressed={editing} className={`pill cursor-pointer ${editing ? "pill-active" : ""}`}>
          {editing ? "Done" : <><svg aria-hidden viewBox="0 0 16 16" className="h-3.5 w-3.5 fill-current"><path d="M7 2h2v5h5v2H9v5H7V9H2V7h5z"/></svg>Add or remove</>}
        </button>
      </div>
    </div>

    {tip && !editing && <div role="status" className="card flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-5 py-4">
      <p className="text-[14px] leading-6"><span className="font-medium">Board saved on this browser.</span> <span className="text-muted">Sign in to keep it on your other devices. It stays free, and you can keep using the site without an account.</span></p>
      <div className="flex shrink-0 items-center gap-2">
        <a href="/account" className="pill pill-active">Sign in</a>
        <button type="button" onClick={dismissTip} className="pill cursor-pointer text-muted">Not now</button>
      </div>
    </div>}

    {editing && <section aria-labelledby="board-help" className="card grid gap-4 p-5 md:grid-cols-[1fr_2fr] md:p-6">
      <div>
        <h2 id="board-help" className="text-base tracking-[-.01em]">Make this page yours</h2>
        <p className="mt-1.5 text-[13px] leading-5 text-muted">Drag any tile to move it. To make it one to four squares wide, open its ••• menu (or right-click it), or drag its right edge. With a keyboard, focus either grip and use the arrow keys. Remove tiles with ×, and add others here. Your layout is saved in this browser.</p>
      </div>
      <div>
        <p className="eyebrow">Add a widget</p>
        {available.length === 0 && offBoard.length === 0 ? <p className="mt-2 text-[13px] text-muted">Every widget is on your board.</p>
          : <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {offBoard.map((tracker) => <li key={tracker.id}>
              <button type="button" onClick={() => commit(addItem(items, trackerTileId(tracker.id)))} className="subcard flex h-full w-full cursor-pointer items-start gap-3 p-3 text-left hover:bg-chip">
                <span aria-hidden className="mono mt-px text-[15px] leading-none">+</span>
                <span><span className="block text-[13px]">{tracker.name}</span><span className="mt-0.5 block text-[12px] leading-4 text-muted">Your tracker, shown as {tracker.view === "ring" ? "an overview" : tracker.view === "list" ? "a list" : "prices"}.</span></span>
              </button>
            </li>)}
            {available.map((widget) => <li key={widget.id}>
            <button type="button" onClick={() => commit(addItem(items, widget.id))} className="subcard flex h-full w-full cursor-pointer items-start gap-3 p-3 text-left hover:bg-chip">
              <span aria-hidden className="mono mt-px text-[15px] leading-none">+</span>
              <span><span className="block text-[13px]">{widget.title}</span><span className="mt-0.5 block text-[12px] leading-4 text-muted">{widget.description}</span></span>
            </button>
          </li>)}</ul>}
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t hairline pt-4">
          <TrackerEditor trackers={trackers} groups={trackerSetup.groups} options={trackerSetup.options}
            onSaved={(_, id) => commit(addItem(items, trackerTileId(id)))}
            triggerClassName="pill cursor-pointer disabled:cursor-not-allowed disabled:opacity-40" triggerLabel="+ New tracker"/>
          <p className="text-[12px] text-muted">Follow whole groups, single names or a mix, or the prices of coins and stocks. Up to {MAX_TRACKERS} trackers ({trackers.length} now).</p>
        </div>
      </div>
    </section>}

    <p aria-live="polite" className="sr-only">{status}</p>

    {items.length === 0 && <p className="card p-8 text-center text-sm text-muted">Your board is empty. Choose Add or remove to add widgets, or Reset to start again.</p>}

    <div className="board-wrap"><div ref={grid} className="board">
      <div ref={indicator} aria-hidden className="drop-glow"/>
      {items.map((item) => {
        const def = {title: titleOf(item.id)};
        const node = nodes[item.id];
        const lifted = dragging === item.id;
        const sizing = resizing === item.id;
        const menuOpen = menu?.id === item.id;
        const span = shownSpan(item);
        return <div key={item.id} data-widget-id={item.id} data-span={item.span}
          onPointerDown={(event) => onPointerDown(event, item.id)} onClickCapture={onClickCapture} onDragStart={(event) => event.preventDefault()}
          onContextMenu={(event) => openMenuAt(event, item.id)}
          className={`tile group/tile relative min-w-0 rounded-panel ${lifted ? "tile-lifted z-20" : ""} ${sizing ? "tile-sizing z-10" : ""}`}>
          <div data-tile-body="" className="tile-body relative h-full rounded-panel">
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
            <button type="button" data-no-drag="" data-menu-for={item.id} aria-haspopup="menu" aria-expanded={menuOpen} aria-label={`Options for ${def.title}: width${isTrackerTile(item.id) ? ", overview or list," : ""} and remove`} title="Width and more"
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
            className={`resize-edge group/edge absolute top-1/2 -right-2.5 z-10 grid h-9 w-5 -translate-y-1/2 cursor-ew-resize touch-none place-items-center rounded-full bg-[var(--raised)] text-[var(--ink)] shadow-[0_2px_8px_rgba(0,0,0,.25),inset_0_0_0_1px_var(--line)] transition-opacity
              ${sizing ? "is-sizing opacity-100" : editing ? "opacity-80" : "opacity-0 group-hover/tile:opacity-80 hover:!opacity-100 focus-visible:opacity-100"}`}>
            {/* A double-headed arrow on a tab that sits on the card's edge: reads as "drag to resize", not as a scrollbar. */}
            <svg aria-hidden viewBox="0 0 12 12" className="h-3 w-3 fill-none stroke-current" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M1.5 6h9M3.5 3.5 1.5 6l2 2.5M8.5 3.5l2 2.5-2 2.5"/></svg>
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
            {(() => {
              const tracker = trackerFor(item.id);
              // A Prices tracker follows coins and tickers, not names, so it has no overview or list to switch to.
              if (!tracker || tracker.view === "prices") return null;
              return <>
                <div className="my-2 h-px bg-[var(--line)]"/>
                <p className="px-2 pb-2 text-[12px] font-medium text-muted">Show as</p>
                <div className="grid grid-cols-2 gap-1">
                  {(["ring", "list"] as const).map((view) => <button key={view} type="button" role="menuitemradio" aria-checked={tracker.view === view}
                    onClick={() => tracker.view === view ? setMenu(null) : setTrackerView(tracker, view)}
                    className={`cursor-pointer rounded-[10px] px-2 py-1.5 text-[13px] hover:bg-[var(--chip)] hover:text-[var(--ink)] ${tracker.view === view ? "bg-[var(--chip)] text-[var(--ink)]" : "text-muted"}`}>
                    {view === "ring" ? "Overview" : "List"}
                  </button>)}
                </div>
              </>;
            })()}
            <div className="my-2 h-px bg-[var(--line)]"/>
            <button type="button" role="menuitem" onClick={() => { setItems((prev) => removeItem(prev, item.id)); setMenu(null); }}
              className="w-full cursor-pointer rounded-[10px] px-2 py-1.5 text-left text-[13px] hover:bg-[var(--chip)]">Remove from board</button>
            {trackerFor(item.id) && <button type="button" role="menuitem" onClick={() => deleteTracker(trackerFor(item.id)!)}
              className="w-full cursor-pointer rounded-[10px] px-2 py-1.5 text-left text-[13px] text-rust hover:bg-[var(--chip)]">Delete tracker</button>}
          </div>}
          </div>
        </div>;
      })}
    </div></div>
  </>;
}
