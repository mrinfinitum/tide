"use client";

import {useEffect} from "react";

type Theme="light"|"dark";
const storageKey="tide-theme";

function systemTheme():Theme{
  return window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";
}

function savedTheme():Theme|null{
  const match=document.cookie.split("; ").find((item)=>item.startsWith(`${storageKey}=`));
  const value=match?.slice(storageKey.length+1);
  return value==="light"||value==="dark"?value:null;
}

function appliedTheme():Theme{
  const value=document.documentElement.dataset.theme;
  return value==="light"||value==="dark"?value:systemTheme();
}

function applyTheme(theme:Theme){
  document.documentElement.dataset.theme=theme;
  document.documentElement.style.colorScheme=theme;
}

export function ThemeToggle(){
  useEffect(()=>{
    const preference=window.matchMedia("(prefers-color-scheme: dark)");
    const followSystem=()=>{
      if(savedTheme())return;
      applyTheme(systemTheme());
    };
    preference.addEventListener("change",followSystem);
    return()=>preference.removeEventListener("change",followSystem);
  },[]);

  const toggle=()=>{
    const next=appliedTheme()==="dark"?"light":"dark";
    applyTheme(next);
    document.cookie=`${storageKey}=${next}; Path=/; Max-Age=31536000; SameSite=Lax${window.location.protocol==="https:"?"; Secure":""}`;
  };

  return <button type="button" onClick={toggle} className="flex h-10 cursor-pointer items-center border border-line bg-surface px-3 text-muted transition-colors hover:border-ink hover:text-ink" aria-label="Toggle light and dark mode" title="Toggle light and dark mode">
    <span className="theme-mode-light items-center gap-2"><svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth="1.8"><path d="M20.2 15.1A8 8 0 0 1 8.9 3.8 8 8 0 1 0 20.2 15.1Z"/></svg><span className="font-mono text-[10px] font-semibold uppercase tracking-[.11em]">Light</span></span>
    <span className="theme-mode-dark items-center gap-2"><svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth="1.8"><path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.64 5.64 7.2 7.2M16.8 16.8l1.56 1.56M18.36 5.64 16.8 7.2M7.2 16.8l-1.56 1.56"/><circle cx="12" cy="12" r="4"/></svg><span className="font-mono text-[10px] font-semibold uppercase tracking-[.11em]">Dark</span></span>
  </button>;
}
