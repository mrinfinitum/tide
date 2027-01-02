"use client";

import {useState} from "react";

/** A picture that disappears when it can't be loaded, so what sits behind it shows instead of a broken-picture icon. */
export function PictureOrNothing({src,className}:{src:string;className:string}){
  const [failed,setFailed]=useState(false);
  if(failed)return null;
  // The ref catches a picture that failed before this component was ready to hear about it.
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={(img)=>{if(img?.complete&&img.currentSrc&&img.naturalWidth===0)setFailed(true);}} src={src} alt="" loading="lazy" decoding="async" onError={()=>setFailed(true)} className={className}/>;
}
