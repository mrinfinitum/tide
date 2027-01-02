"use client";

import {useEffect,useRef,useState} from "react";

/** A reel's first frame as a thumbnail. The clip is asked for only once the tile is near the screen, so a long queue
 *  doesn't load every reel at once. */
export function ClipThumb({src,label,className}:{src:string;label?:string;className:string}){
  const ref=useRef<HTMLVideoElement|null>(null);
  const [near,setNear]=useState(false);
  useEffect(()=>{
    const el=ref.current;
    if(!el||near)return;
    const seen=new IntersectionObserver((entries)=>{if(entries.some((e)=>e.isIntersecting))setNear(true);},{rootMargin:"300px"});
    seen.observe(el);
    return ()=>seen.disconnect();
  },[near]);
  return <video ref={ref} src={near?`${src}#t=0.1`:undefined} muted playsInline preload={near?"metadata":"none"} aria-label={label} aria-hidden={label?undefined:true} className={className}/>;
}
