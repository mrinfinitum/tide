"use client";

import {useState} from "react";
import {CopyButton} from "./copy-button";

export interface CitationFormat{key:string;label:string;text:string}

export function CitationPanel({formats}:{formats:readonly CitationFormat[]}){
  const [active,setActive]=useState(formats[0]?.key??"");
  const current=formats.find((format)=>format.key===active)??formats[0];
  if(!current)return null;
  return <div className="card p-6 md:p-7">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-[16px] font-medium">Cite this version</p>
      <div role="tablist" aria-label="Citation format" className="flex gap-1">
        {formats.map((format)=><button key={format.key} type="button" role="tab" id={`cite-tab-${format.key}`} aria-selected={format.key===current.key} aria-controls="cite-panel"
          onClick={()=>setActive(format.key)} className={`cursor-pointer rounded-md px-2.5 py-1 text-[12px] ${format.key===current.key?"bg-ink text-canvas":"text-muted hover:text-ink"}`}>{format.label}</button>)}
      </div>
    </div>
    <div id="cite-panel" role="tabpanel" aria-labelledby={`cite-tab-${current.key}`} className="mt-4 flex items-start gap-3">
      <pre className="mono min-w-0 flex-1 overflow-x-auto whitespace-pre-wrap break-words rounded-control bg-canvas p-4 text-[12px] leading-5 text-muted shadow-[inset_0_0_0_1px_var(--line)]">{current.text}</pre>
      <CopyButton value={current.text} label={`${current.label} citation`}/>
    </div>
  </div>;
}
