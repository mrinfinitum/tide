"use client";
import {useState} from "react";

/** Instagram's own embed of a post, loaded only when the visitor asks, since it sets Instagram's cookies. */
export function InstagramEmbed({embedUrl,permalink,title}:{embedUrl:string;permalink:string;title:string}){
  const [open,setOpen]=useState(false);
  if(open)return <iframe src={embedUrl} title={`Instagram post: ${title}`} className="block h-[560px] w-full border-0 bg-white" loading="lazy" referrerPolicy="strict-origin-when-cross-origin"/>;
  return <div className="flex aspect-square flex-col items-center justify-center gap-3 bg-[color-mix(in_srgb,var(--line)_45%,transparent)] p-6 text-center">
    <button type="button" onClick={()=>setOpen(true)} className="pill !text-[13px]">Load the post from Instagram</button>
    <p className="text-[12px] leading-5 text-muted">Loading it lets Instagram set cookies. Or <a href={permalink} target="_blank" rel="noopener noreferrer" className="underline">open it on Instagram</a>.</p>
  </div>;
}
