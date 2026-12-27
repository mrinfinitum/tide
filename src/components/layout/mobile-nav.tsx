"use client";

import Link from "next/link";
import {usePathname} from "next/navigation";
import {useEffect,useRef,useState} from "react";
import {createPortal} from "react-dom";
import {LogoLockup} from "@/components/brand/logo";
import {PRIMARY_NAV} from "@/lib/frontier/nav";

const Icon=({open}:{open:boolean})=><svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="1.8" strokeLinecap="round">
  {open?<path d="M6 6l12 12M18 6L6 18"/>:<path d="M4 7h16M4 12h16M4 17h16"/>}
</svg>;

/**
 * Phones only: a hamburger button that opens the site's pages full screen, in large type, with the current page
 * marked. The page behind stops scrolling while it is open; Escape, the close button or choosing a page closes it,
 * and focus returns to the button. It renders into <body>, so no header style can clip it. Wider screens use the
 * header's own row of links, and the footer links every page without JavaScript.
 */
export function MobileNav({active}:{active:string}){
  const [open,setOpen]=useState(false);
  const pathname=usePathname();
  const [shownFor,setShownFor]=useState(pathname);
  const button=useRef<HTMLButtonElement>(null);
  const closeButton=useRef<HTMLButtonElement>(null);
  // Close when the page changes (adjusting state during render, not in an effect).
  if(shownFor!==pathname){setShownFor(pathname);setOpen(false);}

  useEffect(()=>{
    if(!open)return;
    const opener=button.current;
    const {overflow}=document.body.style;
    document.body.style.overflow="hidden";
    closeButton.current?.focus();
    const onKey=(event:KeyboardEvent)=>{if(event.key==="Escape")setOpen(false);};
    window.addEventListener("keydown",onKey);
    return ()=>{document.body.style.overflow=overflow;window.removeEventListener("keydown",onKey);opener?.focus({preventScroll:true});};
  },[open]);

  return <>
    <button ref={button} type="button" onClick={()=>setOpen(true)} aria-expanded={open} aria-controls="mobile-menu" aria-label="Open menu"
      className="pill-group order-2 h-9 w-9 cursor-pointer !justify-center !p-0 md:!hidden">
      <span className="grid place-items-center !p-0 !text-ink"><Icon open={false}/></span>
    </button>
    {open&&createPortal(<div id="mobile-menu" role="dialog" aria-modal="true" aria-label="Site menu"
      className="mobile-menu fixed inset-0 z-[60] flex flex-col overflow-y-auto bg-[#0b0b0b] px-5 pt-[max(.75rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-[#f4f4f4] md:hidden">
      <div className="flex items-center justify-between py-3">
        <Link href="/" onClick={()=>setOpen(false)} aria-label="Frontier Drift, observatory home" className="pill-group on-image"><LogoLockup size={22}/></Link>
        <button ref={closeButton} type="button" onClick={()=>setOpen(false)} aria-label="Close menu" className="grid h-10 w-10 cursor-pointer place-items-center rounded-full bg-white/10 hover:bg-white/15"><Icon open/></button>
      </div>
      <nav aria-label="Primary navigation" className="mt-6 flex-1">
        <ul className="grid">{PRIMARY_NAV.map((link,index)=><li key={link.key} className="mobile-menu-item" style={{"--i":index} as React.CSSProperties}>
          <Link href={link.href} onClick={()=>setOpen(false)} aria-current={active===link.key?"page":undefined}
            className="group flex items-baseline justify-between gap-4 border-b border-white/10 py-3.5 text-[clamp(1.6rem,8vw,2.1rem)] leading-none font-medium tracking-[-.02em] text-white/70 hover:text-white aria-[current=page]:text-white">
            <span>{link.label}</span>
            <span aria-hidden className="text-[15px] text-white/35 group-aria-[current=page]:text-white">{active===link.key?"●":"→"}</span>
          </Link>
        </li>)}</ul>
      </nav>
      <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-[14px] text-white/60">
        <Link href="/releases" onClick={()=>setOpen(false)} className="hover:text-white">Latest release</Link>
        <Link href="/releases#machine-readable" onClick={()=>setOpen(false)} className="hover:text-white">API</Link>
        <Link href="/links" onClick={()=>setOpen(false)} className="hover:text-white">Follow</Link>
      </div>
    </div>,document.body)}
  </>;
}
