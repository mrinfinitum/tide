"use client";

import {useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type PointerEvent} from "react";

const DRAG_DISTANCE = 6; // pixels a mouse or pen moves before a press becomes a drag
const HOLD_MS = 280; // how long a finger rests before a press becomes a drag, so swipes still scroll
const SWAP_PAUSE_MS = 220; // ignore new swaps while cards slide into place

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type Press = {id: string; pointerId: number; x: number; y: number; touch: boolean; timer: number | null};
type Drag = {id: string; lastOver: string | null; swappedAt: number; grabX: number; grabY: number; x: number; y: number};

/**
 * Drag-to-reorder for a grid of cards, shared by the home board and the tracker.
 *
 * Each card is an element inside `grid` carrying `attr` (for example data-widget-id="records") and holding a
 * `[data-tile-body]` child. A mouse or pen drags as soon as it moves; a finger holds briefly first so a swipe
 * still scrolls. The body follows the pointer while the slot it will land in shows as an outline
 * (`tile-lifted`), other cards slide out of the way, and a click that ended a drag is swallowed.
 * The hook owns no order: it calls `move(id, overId)` when the dragged card passes over another, and the caller
 * updates its list. `order` is the caller's current list of ids, used to animate after each change.
 */
export function useDragReorder({attr, order, move, onDrop}: {attr: string; order: readonly string[]; move: (id: string, overId: string) => void; onDrop?: (id: string) => void}) {
  const grid = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const press = useRef<Press | null>(null);
  const drag = useRef<Drag | null>(null);
  const swallowClick = useRef(false);
  const rects = useRef(new Map<string, DOMRect>());
  const handlers = useRef({move, onDrop});
  useEffect(() => { handlers.current = {move, onDrop}; });

  const cardEl = (id: string) => grid.current?.querySelector<HTMLElement>(`[${attr}="${CSS.escape(id)}"]`) ?? null;
  const bodyEl = (card: HTMLElement | null) => card?.querySelector<HTMLElement>(":scope > [data-tile-body]") ?? null;

  // Keep the dragged card under the pointer: its slot may have moved since the last frame.
  const follow = () => {
    const active = drag.current;
    if (!active) return;
    const card = cardEl(active.id);
    const body = bodyEl(card);
    if (!card || !body) return;
    const slot = card.getBoundingClientRect();
    const lift = reducedMotion() ? "" : " scale(1.02)";
    body.style.transform = `translate(${active.x - active.grabX - slot.left}px, ${active.y - active.grabY - slot.top}px)${lift}`;
  };

  // Slide cards from where they were to where they are now (FLIP), so a reorder reads as movement.
  const orderKey = order.join("\n");
  useLayoutEffect(() => {
    const cards = grid.current?.querySelectorAll<HTMLElement>(`[${attr}]`) ?? [];
    const animate = !reducedMotion();
    const next = new Map<string, DOMRect>();
    cards.forEach((card) => {
      const id = card.getAttribute(attr)!;
      const now = card.getBoundingClientRect();
      next.set(id, now);
      const before = rects.current.get(id);
      if (!animate || !before || id === drag.current?.id) return; // the dragged card follows the pointer instead
      const dx = before.left - now.left, dy = before.top - now.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      card.animate([{transform: `translate(${dx}px, ${dy}px)`}, {transform: "translate(0, 0)"}], {duration: 200, easing: "cubic-bezier(.2,.7,.3,1)"});
    });
    rects.current = next;
    follow();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs after every reorder; follow reads refs only
  }, [orderKey, attr]);

  // Once a finger drag has started, stop the page from scrolling under it.
  useEffect(() => {
    const el = grid.current;
    if (!el) return;
    const block = (event: TouchEvent) => { if (drag.current) event.preventDefault(); };
    el.addEventListener("touchmove", block, {passive: false});
    return () => el.removeEventListener("touchmove", block);
  }, []);

  // Window listeners rather than pointer capture: cards move in the page while a drag is under way.
  const onPointerDown = (event: PointerEvent<HTMLElement>, id: string) => {
    if (event.button !== 0 || press.current || drag.current) return;
    const target = event.target as HTMLElement;
    if (target.closest("input, textarea, select, [data-no-drag]")) return;
    const touch = event.pointerType === "touch";
    if (!touch) event.preventDefault(); // no text selection or native link drag while the mouse moves
    const current: Press = {id, pointerId: event.pointerId, x: event.clientX, y: event.clientY, touch, timer: null};
    press.current = current;

    const begin = () => {
      const slot = cardEl(id)?.getBoundingClientRect();
      drag.current = {id, lastOver: null, swappedAt: 0, grabX: current.x - (slot?.left ?? 0), grabY: current.y - (slot?.top ?? 0), x: current.x, y: current.y};
      swallowClick.current = true;
      document.documentElement.classList.add("board-dragging");
      window.addEventListener("scroll", follow, {passive: true});
      setDragging(id);
      if (touch) navigator.vibrate?.(8);
    };
    if (touch) current.timer = window.setTimeout(begin, HOLD_MS);

    const pointerMove = (e: globalThis.PointerEvent) => {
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
      // Only cards in this grid are drop targets.
      const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>(`[${attr}]`);
      const over = hit && grid.current?.contains(hit) ? hit.getAttribute(attr) : null;
      if (!over || over === active.id) { active.lastOver = null; return; }
      const now = performance.now();
      if (over === active.lastOver || now - active.swappedAt < SWAP_PAUSE_MS) return;
      active.lastOver = over;
      active.swappedAt = now;
      handlers.current.move(active.id, over);
    };
    const end = () => {
      window.removeEventListener("pointermove", pointerMove);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      if (current.timer !== null) window.clearTimeout(current.timer);
      press.current = null;
      if (!drag.current) return;
      drag.current = null;
      window.removeEventListener("scroll", follow);
      document.documentElement.classList.remove("board-dragging");
      // Settle the card into its slot from wherever the pointer let go of it.
      const body = bodyEl(cardEl(id));
      if (body) {
        if (!reducedMotion()) {
          body.style.transition = "transform .22s cubic-bezier(.2,.7,.3,1)";
          body.addEventListener("transitionend", () => { body.style.transition = ""; }, {once: true});
        }
        body.style.transform = "";
      }
      setDragging(null);
      handlers.current.onDrop?.(id);
      // A click follows pointerup on the same element; forget the swallow if none comes.
      window.setTimeout(() => { swallowClick.current = false; }, 0);
    };
    window.addEventListener("pointermove", pointerMove);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  const onClickCapture = (event: MouseEvent) => {
    if (!swallowClick.current) return;
    swallowClick.current = false;
    event.preventDefault();
    event.stopPropagation();
  };

  /** True while a press or drag is under way (other gestures should wait). */
  const busy = () => Boolean(press.current || drag.current);
  /** True while a finger is pressing (its long-press would otherwise open the context menu). */
  const touchPressing = () => Boolean(press.current?.touch || drag.current);

  return {grid, dragging, onPointerDown, onClickCapture, busy, touchPressing};
}
