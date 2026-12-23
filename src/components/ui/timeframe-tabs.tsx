"use client";

import { useState } from "react";

export function TimeframeTabs({ labels, initial = 0, onChange }: { labels: readonly string[]; initial?: number; onChange?: (label: string) => void }) {
  const [active, setActive] = useState(initial);
  return (
    <div className="flex gap-4" role="tablist" aria-label="Timeframe">
      {labels.map((label, index) => (
        <button key={label} type="button" role="tab" aria-selected={active === index} onClick={() => { setActive(index); onChange?.(label); }} className={`eyebrow cursor-pointer border-b pb-1 transition-colors ${active === index ? "border-ink text-ink" : "border-transparent hover:text-ink"}`}>{label}</button>
      ))}
    </div>
  );
}
