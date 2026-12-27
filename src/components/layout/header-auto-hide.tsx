"use client";

import {useEffect} from "react";

/** Below this the header is always shown: it is still in its place at the top of the page. */
const TOP=96;
/** Scroll movements smaller than this are ignored, so a resting thumb does not flicker the header. */
const JITTER=8;
const PHONE="(max-width: 767.98px)";

/**
 * Phones only: the header slides away while the reader scrolls down and comes back as soon as they scroll up.
 * It marks the header with data-nav ("shown", "hidden", or on the home page "pinned", where the header floats over
 * the photograph and drops in as a fixed bar instead); globals.css does the rest. It stays shown near the top, while
 * the menu is open and while the header has keyboard focus. Wider screens keep their always-visible sticky bar.
 */
export function HeaderAutoHide({overlay=false}:{overlay?:boolean}){
  useEffect(()=>{
    const header=document.getElementById("site-header");
    if(!header)return;
    const phone=window.matchMedia(PHONE);
    let last=window.scrollY;
    const set=(state:"shown"|"hidden"|"pinned")=>{if(header.dataset.nav!==state)header.dataset.nav=state;};
    const update=()=>{
      const y=window.scrollY;
      const delta=y-last;
      if(!phone.matches||y<TOP){set("shown");last=y;return;}
      if(Math.abs(delta)<JITTER)return;
      const menuOpen=document.getElementById("mobile-menu")!==null;
      // Keyboard focus only: after the menu closes, focus returns to the button, which must not pin the header.
      const focused=header.querySelector(":focus-visible")!==null;
      if(delta<0||menuOpen||focused)set(overlay?"pinned":"shown");
      else set("hidden");
      last=y;
    };
    const onFocus=()=>{if(phone.matches&&window.scrollY>=TOP&&header.querySelector(":focus-visible"))set(overlay?"pinned":"shown");};
    window.addEventListener("scroll",update,{passive:true});
    header.addEventListener("focusin",onFocus);
    phone.addEventListener("change",update);
    update();
    return ()=>{
      window.removeEventListener("scroll",update);
      header.removeEventListener("focusin",onFocus);
      phone.removeEventListener("change",update);
      delete header.dataset.nav;
    };
  },[overlay]);
  return null;
}
