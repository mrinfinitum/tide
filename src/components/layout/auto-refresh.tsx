"use client";

import {useEffect,useRef} from "react";
import {useRouter} from "next/navigation";

const REFRESH_INTERVAL_MS=5*60*1000;

export function AutoRefresh(){
  const router=useRouter();
  const lastRefresh=useRef<number|null>(null);

  useEffect(()=>{
    lastRefresh.current=Date.now();
    let timer:ReturnType<typeof setTimeout>|undefined;
    const schedule=()=>{
      if(timer)clearTimeout(timer);
      const remaining=Math.max(1_000,REFRESH_INTERVAL_MS-(Date.now()-(lastRefresh.current??Date.now())));
      timer=setTimeout(refresh,remaining);
    };
    const refresh=()=>{
      if(document.visibilityState!=="visible"){schedule();return;}
      lastRefresh.current=Date.now();
      router.refresh();
      schedule();
    };
    const refreshIfDue=()=>{
      if(document.visibilityState==="visible"&&Date.now()-(lastRefresh.current??Date.now())>=REFRESH_INTERVAL_MS)refresh();
    };
    schedule();
    document.addEventListener("visibilitychange",refreshIfDue);
    window.addEventListener("focus",refreshIfDue);
    return()=>{
      if(timer)clearTimeout(timer);
      document.removeEventListener("visibilitychange",refreshIfDue);
      window.removeEventListener("focus",refreshIfDue);
    };
  },[router]);

  return null;
}
