"use client";

import {useRouter} from "next/navigation";
import {useEffect, useRef, useState, useTransition, type KeyboardEvent, type PointerEvent, type ReactNode} from "react";
import {
  BOARD_COOKIE, SIZE_LABEL, addItem, availableWidgets, cycleSize, defaultBoard, moveItem, removeItem, serializeBoard, widgetDef,
  type BoardItem, type WidgetId, type WidgetSize,
} from "@/lib/frontier/widgets";

const SPAN: Record<WidgetSize, string> = {third: "md:col-span-2", half: "md:col-span-3", full: "md:col-span-6"};

function saveBoard(items: readonly BoardItem[]) {
  document.cookie = `${BOARD_COOKIE}=${serializeBoard(items)}; Path=/; Max-Age=31536000; SameSite=Lax${window.location.protocol === "https:" ? "; Secure" : ""}`;
}

// The home page's widgets. Outside edit mode they behave like ordinary cards. In edit mode each one gets a
// handle to drag (mouse, pen or touch) or move with the arrow keys, a size switch and a remove button, and
// the widgets not on the board can be added back. Every change is saved to a first-party cookie.
export function WidgetBoard({initial, nodes}: {initial: BoardItem[]; nodes: Partial<Record<WidgetId, ReactNode>>}) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [editing, setEditing] = useState(false);
  const [dragging, setDragging] = useState<WidgetId | null>(null);
  const [moved, setMoved] = useState<WidgetId | null>(null);
  const [refreshing, startRefresh] = useTransition();
  const drag = useRef<{id: WidgetId; lastOver: WidgetId | null} | null>(null);
  const saved = useRef(serializeBoard(initial));

  useEffect(() => {
    const value = serializeBoard(items);
    if (value !== saved.current) { saveBoard(items); saved.current = value; }
  }, [items]);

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

  // Window listeners rather than pointer capture: the handle's element moves in the page as widgets reorder.
  const onPointerDown = (event: PointerEvent<HTMLButtonElement>, id: WidgetId) => {
    if (event.button !== 0) return;
    event.preventDefault();
    drag.current = {id, lastOver: null};
    setDragging(id);
    const move = (e: globalThis.PointerEvent) => {
      const current = drag.current;
      if (!current) return;
      if (e.clientY < 72) window.scrollBy(0, -14); else if (e.clientY > window.innerHeight - 72) window.scrollBy(0, 14);
      const over = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-widget-id]")?.dataset.widgetId as WidgetId | undefined;
      if (!over || over === current.id) { current.lastOver = null; return; }
      if (over === current.lastOver) return;
      current.lastOver = over;
      setItems((prev) => moveItem(prev, current.id, prev.findIndex((item) => item.id === over)));
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      drag.current = null;
      setDragging(null);
      setMoved(id);
      focusHandle(id);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  const available = availableWidgets(items);
  const movedAt = moved ? items.findIndex((item) => item.id === moved) : -1;
  const announcement = moved && movedAt >= 0 ? `${widgetDef(moved).title} is at position ${movedAt + 1} of ${items.length}.` : "";

  return <>
    <div className="flex flex-wrap items-center justify-between gap-3 px-1 pt-1">
      <p className="eyebrow">{editing ? "Editing your board" : "Your board"}</p>
      <div className="flex items-center gap-2">
        {editing && <button type="button" onClick={() => commit(defaultBoard())} className="pill cursor-pointer text-muted">Reset</button>}
        <button type="button" onClick={() => setEditing((on) => !on)} aria-pressed={editing} className={`pill cursor-pointer ${editing ? "pill-active" : ""}`}>
          {editing ? "Done" : <><svg aria-hidden viewBox="0 0 16 16" className="h-3.5 w-3.5 fill-current"><path d="M2 3h5v4H2zM9 3h5v2H9zM9 7h5v6H9zM2 9h5v4H2z"/></svg>Customize</>}
        </button>
      </div>
    </div>

    {editing && <section aria-labelledby="board-help" className="card grid gap-4 p-5 md:grid-cols-[1fr_2fr] md:p-6">
      <div>
        <h2 id="board-help" className="text-base tracking-[-.01em]">Make this page yours</h2>
        <p className="mt-1.5 text-[13px] leading-5 text-muted">Drag a widget by its handle, or focus the handle and use the arrow keys. Switch its size or remove it. Your layout is saved in this browser.</p>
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

    {items.length === 0 && <p className="card p-8 text-center text-sm text-muted">Your board is empty. Choose Customize to add widgets, or Reset to start again.</p>}

    <div className={`grid md:grid-cols-6 ${editing ? "gap-x-2 gap-y-9 pt-5" : "gap-2"}`}>
      {items.map((item) => {
        const def = widgetDef(item.id);
        const node = nodes[item.id];
        return <div key={item.id} data-widget-id={item.id}
          className={`@container relative min-w-0 ${SPAN[item.size]} ${editing ? "rounded-[20px] outline-1 outline-offset-2 outline-dashed outline-[var(--line)]" : ""} ${dragging === item.id ? "z-10 opacity-70" : ""}`}>
          <div inert={editing} className={`h-full *:h-full ${editing ? "select-none" : ""}`}>
            {node ?? <div className="card grid min-h-40 place-items-center p-6 text-[13px] text-muted">{refreshing ? `Loading ${def.title}…` : `${def.title} is unavailable.`}</div>}
          </div>
          {editing && <div className="absolute -top-5 right-4 z-10 flex items-center gap-1 rounded-[12px] bg-[var(--canvas)] p-1 text-[12px] text-[var(--ink)] shadow-[inset_0_0_0_1px_var(--line),0_6px_18px_rgba(0,0,0,.25)]">
            <button type="button" data-handle-for={item.id} aria-label={`Move ${def.title}. Use the arrow keys, or drag.`} title="Drag to move"
              onPointerDown={(event) => onPointerDown(event, item.id)} onKeyDown={(event) => onHandleKey(event, item.id)}
              className={`grid h-8 w-8 touch-none place-items-center rounded-[9px] hover:bg-[var(--raised)] ${dragging === item.id ? "cursor-grabbing" : "cursor-grab"}`}>
              <svg aria-hidden viewBox="0 0 12 16" className="h-4 w-3 fill-current"><circle cx="3" cy="3" r="1.4"/><circle cx="9" cy="3" r="1.4"/><circle cx="3" cy="8" r="1.4"/><circle cx="9" cy="8" r="1.4"/><circle cx="3" cy="13" r="1.4"/><circle cx="9" cy="13" r="1.4"/></svg>
            </button>
            {def.sizes.length > 1 && <button type="button" onClick={() => setItems((prev) => cycleSize(prev, item.id))} aria-label={`Size of ${def.title}: ${SIZE_LABEL[item.size]}. Change size.`} title="Change size"
              className="mono h-8 min-w-10 cursor-pointer rounded-[9px] px-2 hover:bg-[var(--raised)] max-md:hidden">{SIZE_LABEL[item.size]}</button>}
            <button type="button" onClick={() => setItems((prev) => removeItem(prev, item.id))} aria-label={`Remove ${def.title}`} title="Remove"
              className="grid h-8 w-8 cursor-pointer place-items-center rounded-[9px] hover:bg-[var(--raised)]">
              <svg aria-hidden viewBox="0 0 16 16" className="h-3.5 w-3.5 stroke-current" strokeWidth="1.8" strokeLinecap="round"><path d="M4 4l8 8M12 4l-8 8"/></svg>
            </button>
          </div>}
        </div>;
      })}
    </div>
  </>;
}
