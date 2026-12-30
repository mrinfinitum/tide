import {existsSync} from "node:fs";
import {join} from "node:path";
import {describe,expect,it} from "vitest";
import {ARTS_HERITAGE,heritageOf} from "./heritage";
import {ARTS_KINDS} from "./tools";

describe("arts heritage pictures",()=>{
  it("has exactly one work for every medium",()=>{
    for(const kind of ARTS_KINDS)expect(ARTS_HERITAGE.filter((work)=>work.kind===kind.key)).toHaveLength(1);
    expect(heritageOf("video")?.maker).toBe("Eadweard Muybridge");
  });
  it("uses only public-domain Commons files, each credited to its Commons page",()=>{
    for(const work of ARTS_HERITAGE){
      expect(work.licence).toBe("Public domain");
      expect(work.page).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
    }
  });
  it("serves each picture from the site's own copy, which exists in public/",()=>{
    for(const work of ARTS_HERITAGE){
      expect(work.image).toMatch(/^\/arts\/heritage\/[a-z-]+\.webp$/);
      expect(existsSync(join(process.cwd(),"public",work.image))).toBe(true);
    }
    expect(new Set(ARTS_HERITAGE.map((work)=>work.image)).size).toBe(ARTS_HERITAGE.length);
  });
});
