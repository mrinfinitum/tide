"use client";

import {useState, type ReactNode} from "react";

export interface ZoomPanel{key:string;label:string;count:number;node:ReactNode}

/**
 * Zoom buttons over the incident timeline. Each view is drawn on the server; this only picks which one shows. Until
 * the reader chooses, phones show `phoneDefault` and wider screens `wideDefault`, picked with CSS so the first paint
 * is already right.
 */
export function TimelineZoom({panels, phoneDefault, wideDefault}: {panels: ZoomPanel[]; phoneDefault: string; wideDefault: string}) {
  const [chosen, setChosen] = useState<string | null>(null);
  const shown = (key: string) => chosen === null
    ? `${key === phoneDefault ? "" : "max-sm:hidden"} ${key === wideDefault ? "" : "sm:hidden"}`
    : key === chosen ? "" : "hidden";
  // Before a choice the default view's button is lit per screen size (data-default, styled in globals.css).
  const lit = (key: string) => [key === phoneDefault && "phone", key === wideDefault && "wide"].filter(Boolean).join(" ") || undefined;
  return <div>
    <div role="group" aria-label="Zoom the timeline" className="mt-4 flex flex-wrap gap-1.5">
      {panels.map((panel) => <button key={panel.key} type="button" onClick={() => setChosen(panel.key)}
        aria-pressed={chosen === null ? undefined : chosen === panel.key} data-default={chosen === null ? lit(panel.key) : undefined}
        className={`zoom-pill cursor-pointer rounded-full px-3 py-1.5 text-[12px] ring-1 ring-white/15 transition-colors ${chosen === panel.key ? "bg-white text-black" : "text-inverse-muted hover:text-white"}`}>
        {panel.label} <span className="mono ml-0.5 text-[11px] opacity-70">{panel.count}</span>
      </button>)}
    </div>
    {panels.map((panel) => <div key={panel.key} className={shown(panel.key)}>{panel.node}</div>)}
  </div>;
}
