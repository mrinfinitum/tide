import {describe,expect,it} from "vitest";
import {seeded,toolCover} from "./cover";
import {ARTS_TOOLS} from "./tools";

describe("tool covers",()=>{
  it("draws the same cover for the same tool every time",()=>{
    expect(toolCover("suno","music")).toEqual(toolCover("suno","music"));
    expect(seeded("a")()).toBe(seeded("a")());
  });
  it("gives different tools different covers",()=>{
    const hues=new Set(ARTS_TOOLS.map((tool)=>JSON.stringify(toolCover(tool.key,tool.kind).orbs)));
    expect(hues.size).toBe(ARTS_TOOLS.length);
  });
  it("keeps hues off the site's status colors and shapes inside the frame",()=>{
    for(const tool of ARTS_TOOLS){
      const cover=toolCover(tool.key,tool.kind);
      expect(cover.hue).toBeGreaterThanOrEqual(200);
      expect(cover.hue).toBeLessThanOrEqual(340);
      for(const shape of [...cover.orbs,...cover.frames]){expect(shape.hue).toBeGreaterThanOrEqual(200);expect(shape.hue).toBeLessThanOrEqual(340);}
      for(const orb of cover.orbs){expect(orb.x).toBeGreaterThanOrEqual(0);expect(orb.x).toBeLessThanOrEqual(320);expect(orb.y).toBeLessThanOrEqual(180);}
      for(const bar of cover.bars){expect(bar).toBeGreaterThan(0);expect(bar).toBeLessThanOrEqual(1);}
      expect(cover.timecode).toMatch(/^0\d:\d\d:\d\d$/);
    }
  });
});
