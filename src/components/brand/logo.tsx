// Frontier Drift logo: a box holding a baseline with a curve lifting off it. Geometry lives in mark.ts.
import {MARK} from "./mark";
export {MARK,MARK_COLOURS,LOGO_SVG,LOGO_SVG_ANIMATED} from "./mark";

// Colours follow the theme: the box is ink, the strokes are the canvas.
export function LogoMark({size=28,className="",animated=false}:{size?:number;className?:string;animated?:boolean}){
  return <svg viewBox={MARK.viewBox} width={size} height={size} className={`${animated?"logo-draw ":""}${className}`} aria-hidden="true" focusable="false">
    <rect width="48" height="48" rx={MARK.radius} fill="var(--ink)"/>
    <path d={MARK.baseline} pathLength={1} fill="none" stroke="var(--canvas)" strokeWidth={MARK.stroke} strokeLinecap="round"/>
    <path d={MARK.curve} pathLength={1} fill="none" stroke="var(--canvas)" strokeWidth={MARK.stroke} strokeLinecap="round"/>
  </svg>;
}

export function LogoLockup({size=26}:{size?:number}){
  return <span className="inline-flex items-center gap-2.5">
    <LogoMark size={size}/>
    <span className="logo-word text-[15px] font-medium tracking-[-.03em] text-ink">Frontier Drift</span>
  </span>;
}

