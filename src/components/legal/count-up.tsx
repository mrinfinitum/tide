"use client";

import {useEffect, useRef, useState} from "react";

/** A whole number that counts up from zero the first time it scrolls into view. The server renders the real figure,
 *  so it is right without JavaScript, for readers who ask for reduced motion, and for one already on screen when
 *  the page opens: only a number still below the fold is reset to zero, out of sight, before it counts. */
export function CountUp({value}: {value: number}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(value);

  useEffect(() => {
    const node = ref.current;
    if (!node || value === 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (node.getBoundingClientRect().top < innerHeight) return;
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      const step = (time: number) => {
        const t = Math.min(1, (time - start) / 1100);
        setShown(Math.round(value * (1 - Math.pow(1 - t, 3))));
        if (t < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    }, {threshold: 0.6});
    frame = requestAnimationFrame(() => { setShown(0); observer.observe(node); });
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [value]);

  return <span ref={ref} className="tabular-nums">{shown.toLocaleString("en-US")}</span>;
}
