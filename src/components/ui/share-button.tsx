"use client";

import {useEffect, useId, useRef, useState} from "react";

/** Plain share links: no third-party buttons, scripts or tracking, only each network's public "share this URL" page. */
const networks=(url:string,title:string)=>{
  const u=encodeURIComponent(url),t=encodeURIComponent(title);
  return [
    {label:"X",href:`https://x.com/intent/post?text=${t}&url=${u}`},
    {label:"Bluesky",href:`https://bsky.app/intent/compose?text=${encodeURIComponent(`${title} ${url}`)}`},
    {label:"LinkedIn",href:`https://www.linkedin.com/sharing/share-offsite/?url=${u}`},
    {label:"Facebook",href:`https://www.facebook.com/sharer/sharer.php?u=${u}`},
  ];
};

const ShareIcon=()=><svg aria-hidden viewBox="0 0 24 24" className="size-[17px]" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
  <path d="M12 15V3"/><path d="m7.5 7.5 4.5-4.5 4.5 4.5"/><path d="M8 10H6a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1h-2"/>
</svg>;

/** A share button. On phones and tablets it opens the device's own share sheet; elsewhere (or if that is cancelled
 *  as unsupported) a small menu with "Copy link" and plain links to X, Bluesky, LinkedIn and Facebook. It sits
 *  above a card's full-card link (relative z-10), and the menu opens upward so a card's rounded clip keeps it. */
export function ShareButton({url,title,tone="default",className=""}:{url:string;title:string;tone?:"default"|"inverse";className?:string}){
  const [open,setOpen]=useState(false);
  const [copied,setCopied]=useState(false);
  const box=useRef<HTMLDivElement>(null);
  const menuId=useId();

  useEffect(()=>{
    if(!open)return;
    const away=(event:PointerEvent)=>{if(!box.current?.contains(event.target as Node))setOpen(false);};
    const escape=(event:KeyboardEvent)=>{if(event.key==="Escape")setOpen(false);};
    document.addEventListener("pointerdown",away);
    document.addEventListener("keydown",escape);
    return ()=>{document.removeEventListener("pointerdown",away);document.removeEventListener("keydown",escape);};
  },[open]);

  const share=async()=>{
    const touch=window.matchMedia("(pointer: coarse)").matches;
    if(touch&&typeof navigator.share==="function"){
      try{await navigator.share({title,url});return;}
      catch(error){if((error as DOMException).name==="AbortError")return;}
    }
    setCopied(false);
    setOpen((value)=>!value);
  };
  const copy=async()=>{
    try{await navigator.clipboard.writeText(url);setCopied(true);setTimeout(()=>setOpen(false),900);}
    catch{setCopied(false);}
  };

  const ink=tone==="inverse"?"text-white/80 hover:text-white hover:bg-white/15":"text-muted hover:text-ink hover:bg-raised";
  const item="block w-full rounded-[8px] px-3 py-2 text-left text-[13px] text-ink hover:bg-raised";
  return <div ref={box} className={`relative z-10 shrink-0 ${className}`}>
    <button type="button" onClick={share} aria-haspopup="menu" aria-expanded={open} aria-controls={open?menuId:undefined}
      aria-label={`Share “${title}”`} title="Share" className={`grid size-8 place-items-center rounded-full transition-colors ${ink}`}>
      <ShareIcon/>
    </button>
    {open&&<div id={menuId} role="menu" aria-label="Share" className="absolute right-0 bottom-full mb-2 w-44 rounded-[12px] border hairline bg-surface p-1.5 shadow-[0_12px_32px_rgba(0,0,0,.18)]">
      <button type="button" role="menuitem" onClick={copy} className={item}>{copied?"Link copied":"Copy link"}</button>
      {networks(url,title).map((network)=><a key={network.label} role="menuitem" href={network.href} target="_blank" rel="noopener noreferrer" onClick={()=>setOpen(false)} className={item}>{network.label}</a>)}
    </div>}
  </div>;
}
