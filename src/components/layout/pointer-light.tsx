"use client";

import {useEffect} from "react";

/**
 * A soft light that follows the pointer across whichever card it is over (see `.card` in globals.css). One
 * listener for the whole page: it writes the pointer's position on the card as --mx/--my, and CSS draws the
 * light only while the card is hovered. Mice and trackpads only; touch screens and reduced motion get none.
 */
export function PointerLight(){
  useEffect(()=>{
    if(!matchMedia("(hover: hover) and (pointer: fine)").matches||matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame=0;
    let last:PointerEvent|null=null;
    const paint=()=>{
      frame=0;
      if(!last) return;
      const card=(last.target as Element|null)?.closest?.(".card");
      if(!(card instanceof HTMLElement)) return;
      const box=card.getBoundingClientRect();
      card.style.setProperty("--mx",`${Math.round(last.clientX-box.left)}px`);
      card.style.setProperty("--my",`${Math.round(last.clientY-box.top)}px`);
    };
    const move=(event:PointerEvent)=>{last=event;if(!frame) frame=requestAnimationFrame(paint);};
    document.addEventListener("pointermove",move,{passive:true});
    return ()=>{document.removeEventListener("pointermove",move);if(frame) cancelAnimationFrame(frame);};
  },[]);
  return null;
}
