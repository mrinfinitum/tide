"use client";
import {useEffect,useRef} from "react";
import {usePathname,useRouter} from "next/navigation";

/**
 * The story pop-up: a modal dialog over the page the reader was on, which stays visible behind it (no dimming:
 * the pop-up's own shadow and outline set it apart). Escape, the close button, a click outside
 * and the browser's Back button all close it, and closing returns to that page where it was left. A link inside the
 * pop-up to another page leaves the slot holding its last content, so the pop-up shows only while the address is a story.
 */
export function StoryModal({label,children}:{label:string;children:React.ReactNode}){
  const onStory=usePathname().startsWith("/news/");
  return onStory?<StoryDialog label={label}>{children}</StoryDialog>:null;
}

function StoryDialog({label,children}:{label:string;children:React.ReactNode}){
  const router=useRouter();
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const dialog=ref.current;
    if(dialog&&!dialog.open)dialog.showModal();
    const root=document.documentElement,previous=root.style.overflow;
    root.style.overflow="hidden";
    return ()=>{root.style.overflow=previous;};
  },[]);
  const close=()=>ref.current?.close();
  return <dialog ref={ref} aria-label={label} onClose={()=>router.back()} onClick={(event)=>{if(event.target===event.currentTarget)close();}}
    className="m-auto max-h-[calc(100dvh-2rem)] w-[min(56rem,calc(100vw-1.5rem))] overflow-y-auto overscroll-contain rounded-[var(--radius-panel)] bg-transparent p-0 text-ink shadow-[0_32px_80px_rgba(0,0,0,.55),0_0_0_1px_var(--line)] backdrop:bg-transparent">
    <div className="relative">
      <button type="button" onClick={close} aria-label="Close" className="absolute top-3 right-3 z-10 grid size-9 place-items-center rounded-full bg-black/55 text-white ring-1 ring-white/20 backdrop-blur hover:bg-black/75">
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
      </button>
      {children}
    </div>
  </dialog>;
}
