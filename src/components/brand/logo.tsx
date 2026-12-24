// Frontier Drift logo B: a box holding a baseline with a curve lifting off it.
// Colours follow the theme: the box is ink, the strokes are the canvas.
export function LogoMark({size=28,className=""}:{size?:number;className?:string}){
  return <svg viewBox="0 0 48 48" width={size} height={size} className={className} aria-hidden="true" focusable="false">
    <rect width="48" height="48" rx="7" fill="var(--ink)"/>
    <path d="M10 36.5H38" stroke="var(--canvas)" strokeWidth="2.4" strokeLinecap="round"/>
    <path d="M10 36.5C22 36.5 23 12 38 12" fill="none" stroke="var(--canvas)" strokeWidth="3" strokeLinecap="round"/>
  </svg>;
}

export function LogoLockup({size=26}:{size?:number}){
  return <span className="inline-flex items-center gap-2.5">
    <LogoMark size={size}/>
    <span className="text-[15px] font-medium tracking-[-.03em] text-ink">Frontier Drift</span>
  </span>;
}

/** Fixed-colour SVG markup for icons and social images, where CSS variables are unavailable. */
export const LOGO_SVG=(box="#ededed",stroke="#0a0a0a")=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="7" fill="${box}"/><path d="M10 36.5H38" stroke="${stroke}" stroke-width="2.4" stroke-linecap="round"/><path d="M10 36.5C22 36.5 23 12 38 12" fill="none" stroke="${stroke}" stroke-width="3" stroke-linecap="round"/></svg>`;
