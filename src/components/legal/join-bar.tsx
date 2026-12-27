"use client";

import {useEffect, useState} from "react";

/** Phones only: a slim "Become a supporter" bar along the bottom once the checkout in the header has scrolled away,
 *  hidden again whenever the checkout is back on screen. */
export function JoinBar({target}: {target: string}) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const node = document.getElementById(target);
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry) setShow(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [target]);

  return <div aria-hidden={!show} className={`fixed inset-x-3 bottom-3 z-40 transition-[opacity,translate] duration-300 md:hidden ${show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"}`}>
    <a href={`#${target}`} tabIndex={show ? 0 : -1} className="flex items-center justify-between gap-3 rounded-full bg-[var(--ink)] py-2 pl-5 pr-2 text-[15px] font-medium text-[var(--canvas)] shadow-[0_18px_40px_-18px_rgba(0,0,0,.6)]">
      Become a supporter
      <span className="grid size-9 place-items-center rounded-full bg-[var(--canvas)] text-[var(--ink)]">
        <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden><path d="M8 3v10M3.5 8.5 8 13l4.5-4.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>
      </span>
    </a>
  </div>;
}
