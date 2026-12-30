"use client";

import {useState} from "react";

// Drift's dodges for "Not Allowed to Say". Each one stays inside the show's rules: nothing about 2045 beyond
// the personal and vague (his boss, his socks, home), and never a real event, company, product, number or date.
const DODGES=[
  "In twenty forty-five, everyone\u2026 has a lovely day. Probably. I\u2019m not allowed to say.",
  "Is it true that\u2014 Sorry. I\u2019m going to stop you there.",
  "I can tell you one thing about twenty forty-five. The socks are very comfortable. That\u2019s all you\u2019re getting.",
  "My boss would like me to remind you that I am not allowed to say. She\u2019s very good at her job.",
  "Ask me about this week instead. This week, I\u2019m allowed.",
  "In twenty forty-five we\u2026 nope. Not allowed.",
];

/** "Ask Drift about 2045": every press gets a different dodge, and never an answer. */
export function AskDrift(){
  const [turn,setTurn]=useState<number|null>(null);
  const line=turn===null?null:DODGES[turn%DODGES.length];
  return <div className="flex h-full flex-col">
    <p className="eyebrow kicker [--kicker:var(--amber)]">Not Allowed to Say</p>
    <h3 className="section-title mt-3">Ask Drift what 2045 is like.</h3>
    <p className="mt-2 text-sm leading-6 text-muted">He&apos;s from there. He would love to tell you. He can&apos;t.</p>
    <div aria-live="polite" className="subcard mt-5 flex min-h-28 flex-1 items-center px-5 py-4">
      {line
        ?<p className="text-[17px] leading-7 text-pretty text-ink"><span aria-hidden="true" className="mr-1 text-muted">{"\u201C"}</span>{line}<span aria-hidden="true" className="ml-0.5 text-muted">{"\u201D"}</span></p>
        :<p className="text-sm text-muted">Go on. Ask him.</p>}
    </div>
    <div className="mt-4 flex items-center gap-3">
      <button type="button" onClick={()=>setTurn((t)=>t===null?0:t+1)} className="pill">{turn===null?"Ask Drift about 2045":"Ask again"}</button>
      {turn!==null&&turn>=DODGES.length-1&&<span className="meta">He&apos;s not going to crack.</span>}
    </div>
  </div>;
}
