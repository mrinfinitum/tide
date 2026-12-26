"use client";

import {syncPreference} from "@/lib/account/sync-client";

type Theme="light"|"dark";
const storageKey="tide-theme";

// Dark is the default look; light is an explicit choice saved in a cookie.
function appliedTheme():Theme{
  return document.documentElement.dataset.theme==="light"?"light":"dark";
}

function applyTheme(theme:Theme){
  document.documentElement.dataset.theme=theme;
  document.documentElement.style.colorScheme=theme;
}

export function ThemeToggle(){
  const toggle=()=>{
    const next=appliedTheme()==="dark"?"light":"dark";
    applyTheme(next);
    document.cookie=`${storageKey}=${next}; Path=/; Max-Age=31536000; SameSite=Lax${window.location.protocol==="https:"?"; Secure":""}`;
    syncPreference("theme",next);
  };

  return <button type="button" onClick={toggle} className="pill-group h-9 cursor-pointer text-muted hover:text-ink" aria-label="Toggle light and dark mode" title="Toggle light and dark mode">
    <span className="theme-mode-light items-center gap-2"><svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth="1.8"><path d="M20.2 15.1A8 8 0 0 1 8.9 3.8 8 8 0 1 0 20.2 15.1Z"/></svg><span className="sr-only">Light</span></span>
    <span className="theme-mode-dark items-center gap-2"><svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth="1.8"><path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.64 5.64 7.2 7.2M16.8 16.8l1.56 1.56M18.36 5.64 16.8 7.2M7.2 16.8l-1.56 1.56"/><circle cx="12" cy="12" r="4"/></svg><span className="sr-only">Dark</span></span>
  </button>;
}
