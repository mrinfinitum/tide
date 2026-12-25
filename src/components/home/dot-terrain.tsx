"use client";

import {useEffect, useRef} from "react";
import {DOT_FIELD, dotField} from "@/lib/frontier/dot-field";

// The animated dot terrain across the bottom of the home hero. Decoration only, hidden from assistive
// technology. It pauses when scrolled out of view or when the tab is hidden, caps itself near 30 frames a
// second, and draws a single still frame for people who ask for reduced motion.
export function DotTerrain({className = ""}: {className?: string}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0, height = 0, frame = 0, last = 0, visible = true;
    const start = performance.now();

    const draw = (t: number) => {
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, canvas.width, canvas.height);
      const scale = canvas.width / Math.max(1, width);
      context.setTransform(scale, 0, 0, scale, 0, 0);
      const buckets: Path2D[] = Array.from({length: DOT_FIELD.levels + 1}, () => new Path2D());
      for (const dot of dotField(width, height, t)) {
        const path = buckets[dot.level];
        path.moveTo(dot.x + dot.r, dot.y);
        path.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2);
      }
      buckets.forEach((path, level) => {
        if (level === 0) return;
        context.fillStyle = `rgba(236, 240, 238, ${(level / DOT_FIELD.levels).toFixed(3)})`;
        context.fill(path);
      });
    };

    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (now - last < 32) return;
      last = now;
      draw((now - start) / 1000);
    };
    const run = () => {
      cancelAnimationFrame(frame);
      if (still.matches || !visible) draw(still.matches ? 0 : (performance.now() - start) / 1000);
      else frame = requestAnimationFrame(loop);
    };

    const resize = () => {
      const box = canvas.getBoundingClientRect();
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      width = box.width;
      height = box.height;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      run();
    };
    const sizes = new ResizeObserver(resize);
    sizes.observe(canvas);
    const view = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); });
    view.observe(canvas);
    still.addEventListener("change", run);
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      view.disconnect();
      still.removeEventListener("change", run);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className={className}/>;
}
