import {readFileSync} from "node:fs";
import {describe,expect,it} from "vitest";
import {LOGO_SVG,LOGO_SVG_ANIMATED,MARK,MARK_COLOURS} from "./mark";

describe("logo mark",()=>{
  it("draws both lines at one stroke width from one starting point, so the bottom edge has no bulge",()=>{
    const widths=[...LOGO_SVG().matchAll(/stroke-width="([\d.]+)"/g)].map((m)=>m[1]);
    expect(widths).toEqual([String(MARK.stroke),String(MARK.stroke)]);
    expect(MARK.baseline.split("H")[0]).toBe(MARK.curve.split("C")[0]);
  });
  it("animates both lines in the animated file, and lets reduced motion show the finished mark",()=>{
    const svg=LOGO_SVG_ANIMATED(MARK_COLOURS.onLight.box,MARK_COLOURS.onLight.stroke);
    expect(svg.match(/class="l/g)).toHaveLength(2);
    expect(svg).toContain("prefers-reduced-motion");
    expect(svg).toContain(MARK_COLOURS.onLight.box);
  });
  it("keeps the favicon and brand files in step with the geometry (run node scripts/export-logo.ts after a change)",()=>{
    expect(readFileSync("src/app/icon.svg","utf8").trim()).toBe(LOGO_SVG());
    expect(readFileSync("public/brand/frontier-drift-mark-on-light.svg","utf8").trim()).toBe(LOGO_SVG(MARK_COLOURS.onLight.box,MARK_COLOURS.onLight.stroke));
    expect(readFileSync("public/brand/frontier-drift-mark-animated-loop-on-dark.svg","utf8").trim()).toBe(LOGO_SVG_ANIMATED(undefined,undefined,{loop:true}));
  });
});
