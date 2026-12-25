"use client";
import {useEffect, useRef} from "react";
import {asciiFrame} from "@/lib/frontier/ascii-field";

const FPS = 20;

/**
 * Paints the moving ASCII field over the text of the FD mark. The greeting text underneath stays in the
 * page for machines; this canvas is decoration. Not started under prefers-reduced-motion (the static dot
 * mark stays), and paused while off screen or while the tab is hidden.
 */
export function AsciiMarkCanvas({mask, text}: {mask: boolean[][]; text: string[]}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    const pre = host?.querySelector("pre");
    const ctx = canvas?.getContext("2d");
    if (!canvas || !host || !pre || !ctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let cellW = 0, cellH = 0, font = "", baseline = 0;
    const cols = text[0]?.length ?? 0, rows = text.length;
    const measure = () => {
      const style = getComputedStyle(pre);
      const size = parseFloat(style.fontSize);
      font = `${style.fontWeight} ${size}px ${style.fontFamily}`;
      ctx.font = font;
      cellW = ctx.measureText("0").width + parseFloat(style.letterSpacing || "0");
      cellH = parseFloat(style.lineHeight) || size * 1.18;
      baseline = cellH * 0.78;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.ceil(cols * cellW * dpr);
      canvas.height = Math.ceil(rows * cellH * dpr);
      canvas.style.width = `${cols * cellW}px`;
      canvas.style.height = `${rows * cellH}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, cols * cellW, rows * cellH);
      ctx.font = font;
      ctx.textBaseline = "alphabetic";
      const frame = asciiFrame(mask, text, t);
      for (let r = 0; r < frame.length; r++) for (let c = 0; c < frame[r].length; c++) {
        const cell = frame[r][c];
        if (cell.ch === " ") continue;
        ctx.fillStyle = cell.mark ? `rgba(242,242,240,${cell.alpha})` : `rgba(255,255,255,${cell.alpha})`;
        ctx.fillText(cell.ch, c * cellW, r * cellH + baseline);
      }
    };

    let raf = 0, last = 0, visible = true;
    const start = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 1000 / FPS) return;
      last = now;
      draw((now - start) / 1000);
    };
    const run = () => { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(loop); };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };

    measure();
    draw(0);
    host.dataset.asciiLive = "";
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) run(); else stop(); });
    observer.observe(host);
    const onVisibility = () => (document.hidden ? stop() : run());
    document.addEventListener("visibilitychange", onVisibility);
    const resize = new ResizeObserver(() => { measure(); draw((performance.now() - start) / 1000); });
    resize.observe(pre);
    run();
    return () => { stop(); observer.disconnect(); resize.disconnect(); document.removeEventListener("visibilitychange", onVisibility); delete host.dataset.asciiLive; };
  }, [mask, text]);

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute left-0 top-0"/>;
}
