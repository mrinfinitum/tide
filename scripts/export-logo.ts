// Writes every static copy of the Frontier Drift mark from the one geometry in src/components/brand/mark.ts:
// the favicon (src/app/icon.svg) and the brand files in public/brand/, static and animated, in both colourways.
//
//   node scripts/export-logo.ts
import {mkdirSync,writeFileSync} from "node:fs";
import {LOGO_SVG,LOGO_SVG_ANIMATED,MARK_COLOURS} from "../src/components/brand/mark.ts";

const out="public/brand";
mkdirSync(out,{recursive:true});
const files:Record<string,string>={"src/app/icon.svg":LOGO_SVG()};
for(const [name,{box,stroke}] of Object.entries(MARK_COLOURS)){
  const tone=name==="onDark"?"on-dark":"on-light";
  files[`${out}/frontier-drift-mark-${tone}.svg`]=LOGO_SVG(box,stroke);
  files[`${out}/frontier-drift-mark-animated-${tone}.svg`]=LOGO_SVG_ANIMATED(box,stroke);
  files[`${out}/frontier-drift-mark-animated-loop-${tone}.svg`]=LOGO_SVG_ANIMATED(box,stroke,{loop:true});
}
for(const [path,svg] of Object.entries(files)){writeFileSync(path,svg+"\n");console.log("wrote",path);}
