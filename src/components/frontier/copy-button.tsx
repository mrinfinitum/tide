"use client";

import {useState} from "react";

export function CopyButton({value,label}:{value:string;label:string}){
  const [copied,setCopied]=useState(false);
  const copy=async()=>{
    try{await navigator.clipboard.writeText(value);setCopied(true);setTimeout(()=>setCopied(false),1600);}catch{setCopied(false);}
  };
  return <button type="button" onClick={copy} className="pill shrink-0 cursor-pointer !px-2.5 !py-1 !text-[11px] text-muted hover:text-ink" aria-label={`Copy ${label}`}>
    <span aria-live="polite">{copied?"Copied":"Copy"}</span>
  </button>;
}
