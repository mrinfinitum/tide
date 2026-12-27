// Frontier Drift mark: geometry and fixed-colour SVG builders, with no React, so scripts/export-logo.ts can run
// it under plain Node. logo.tsx draws the same geometry in theme colours.
// One geometry for every copy of the mark (header, footer, favicon, app icon, social image, the files in
// public/brand). Both lines share one stroke width and start at the same point, the curve leaving the baseline
// along it, so the bottom edge stays a single straight line with no swelling where they part.
export const MARK={
  viewBox:"0 0 48 48",
  radius:7,
  stroke:2.75,
  baseline:"M10 36.5H38",
  curve:"M10 36.5C22 36.5 23 12 38 12",
} as const;

/** Fixed colourways for places without CSS variables. onDark: a light box for dark backgrounds; onLight the reverse. */
export const MARK_COLOURS={onDark:{box:"#efebe6",stroke:"#0d0b0a"},onLight:{box:"#121212",stroke:"#f4f3ef"}} as const;

const paths=(stroke:string,lineAttrs="",curveAttrs="")=>
  `<path${lineAttrs} d="${MARK.baseline}" fill="none" stroke="${stroke}" stroke-width="${MARK.stroke}" stroke-linecap="round"/>`+
  `<path${curveAttrs} d="${MARK.curve}" fill="none" stroke="${stroke}" stroke-width="${MARK.stroke}" stroke-linecap="round"/>`;

/** Fixed-colour SVG markup for icons and social images, where CSS variables are unavailable. */
export const LOGO_SVG=(box:string=MARK_COLOURS.onDark.box,stroke:string=MARK_COLOURS.onDark.stroke)=>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${MARK.viewBox}"><rect width="48" height="48" rx="${MARK.radius}" fill="${box}"/>${paths(stroke)}</svg>`;

/**
 * The animated mark as a standalone SVG: both lines draw out from their shared starting point at the bottom left,
 * the baseline running flat to the right while the curve lifts away from it. loop: draw, hold, fade, repeat (for
 * showcases); otherwise it draws once and stays. Reduced motion shows the finished mark. Dash 1, gap 2, hidden at
 * offset 1.01: no zero-length dash, so no round-cap dot shows at either end before the line arrives.
 */
export const LOGO_SVG_ANIMATED=(box:string=MARK_COLOURS.onDark.box,stroke:string=MARK_COLOURS.onDark.stroke,{loop=false}:{loop?:boolean}={})=>{
  const style=loop
    ?`.l{stroke-dasharray:1 2;animation:d 4s cubic-bezier(.2,.7,.2,1) infinite}.c{animation-name:dc}`+
      `@keyframes d{0%{stroke-dashoffset:1.01;opacity:1}30%{stroke-dashoffset:0}85%{stroke-dashoffset:0;opacity:1}100%{stroke-dashoffset:0;opacity:0}}`+
      `@keyframes dc{0%,4%{stroke-dashoffset:1.01;opacity:1}36%{stroke-dashoffset:0}85%{stroke-dashoffset:0;opacity:1}100%{stroke-dashoffset:0;opacity:0}}`
    :`.l{stroke-dasharray:1 2;stroke-dashoffset:1.01;animation:d 1.1s cubic-bezier(.2,.7,.2,1) .15s forwards}.c{animation-duration:1.3s;animation-delay:.25s}`+
      `@keyframes d{to{stroke-dashoffset:0}}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${MARK.viewBox}"><style>${style}@media (prefers-reduced-motion:reduce){.l{animation:none;stroke-dashoffset:0;opacity:1}}</style>`+
    `<rect width="48" height="48" rx="${MARK.radius}" fill="${box}"/>${paths(stroke,' class="l" pathLength="1"',' class="l c" pathLength="1"')}</svg>`;
};
