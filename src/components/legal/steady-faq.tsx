"use client";

import {useCallback, useEffect, useRef, useState, type ReactNode} from "react";

export interface FaqItem {q: string; a: ReactNode}

const ANSWER = "pb-6 pr-12 text-[15px] leading-7 text-muted [&_a]:text-link [&_a]:text-ink [&_strong]:font-medium [&_strong]:text-ink";

/**
 * Questions that open one at a time (native exclusive <details>) without moving what comes after them. The list
 * always keeps room for its longest answer: an invisible stack of every answer, at the list's width, gives that
 * height, and a spacer under the list holds whatever the open answer doesn't use. Without JavaScript the
 * questions still open; the page below simply moves as they do.
 */
export function SteadyFaq({items, name}: {items: FaqItem[]; name: string}) {
  const list = useRef<HTMLDivElement>(null);
  const sizer = useRef<HTMLDivElement>(null);
  const [reserve, setReserve] = useState(0);

  const measure = useCallback(() => {
    // Fractional heights, so rounding never nudges the page by a pixel.
    const tallest = sizer.current?.getBoundingClientRect().height ?? 0;
    const open = list.current?.querySelector("details[open] > [data-answer]")?.getBoundingClientRect().height ?? 0;
    setReserve(Math.max(0, tallest - open));
  }, []);

  useEffect(() => {
    measure();
    const observer = new ResizeObserver(measure);
    if (sizer.current) observer.observe(sizer.current);
    return () => observer.disconnect();
  }, [measure]);

  return <div className="relative">
    <div ref={list} className="divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
      {items.map((item) => <details key={item.q} name={name} onToggle={measure} className="group">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[16px] font-medium [&::-webkit-details-marker]:hidden">
          {item.q}
          <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--chip)] transition-transform duration-200 group-open:rotate-45">
            <svg viewBox="0 0 16 16" width="12" height="12"><path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
          </span>
        </summary>
        <div data-answer className={ANSWER}>{item.a}</div>
      </details>)}
    </div>
    <div aria-hidden style={{height: reserve}}/>
    {/* Every answer stacked in one cell, never shown: its height is the longest answer's at the current width. */}
    <div ref={sizer} aria-hidden className="pointer-events-none invisible absolute inset-x-0 top-0 grid">
      {items.map((item) => <div key={item.q} className={`${ANSWER} [grid-area:1/1]`}>{item.a}</div>)}
    </div>
  </div>;
}
