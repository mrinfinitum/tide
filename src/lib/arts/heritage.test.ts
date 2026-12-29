import {describe,expect,it} from "vitest";
import {ARTS_HERITAGE,heritageOf} from "./heritage";
import {ARTS_KINDS} from "./tools";
import {displayableFeedImage} from "@/lib/future-feed/image-hosts";

describe("arts heritage pictures",()=>{
  it("has exactly one work for every medium",()=>{
    for(const kind of ARTS_KINDS)expect(ARTS_HERITAGE.filter((work)=>work.kind===kind.key)).toHaveLength(1);
    expect(heritageOf("video")?.maker).toBe("Eadweard Muybridge");
  });
  it("uses only public-domain Commons files, served from an allowed thumbnail host",()=>{
    for(const work of ARTS_HERITAGE){
      expect(work.licence).toBe("Public domain");
      expect(work.page).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
      expect(displayableFeedImage(work.image)).toBe(work.image);
    }
  });
  it("points each thumbnail at its own Commons file",()=>{
    for(const work of ARTS_HERITAGE)expect(work.image).toContain(work.page.split("File:")[1]);
  });
});
