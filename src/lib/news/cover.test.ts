import {describe,expect,it} from "vitest";
import {coverKey,coverSvg,hash32,parseCoverKey} from "./cover";

describe("story covers",()=>{
  it("gives a story the same key and drawing every time",()=>{
    const key=coverKey("5b0c7c1e-1111-4222-8333-944455556666");
    expect(key).toBe(coverKey("5b0c7c1e-1111-4222-8333-944455556666"));
    expect(coverSvg(key)).toBe(coverSvg(key));
  });
  it("draws different stories differently",()=>{
    expect(coverSvg(coverKey("a"))).not.toBe(coverSvg(coverKey("b")));
    const styles=new Set(Array.from({length:40},(_,i)=>coverKey(`story-${i}`).slice(0,2)));
    expect(styles.size).toBeGreaterThan(12);
  });
  it("renders every motif",()=>{
    expect(parseCoverKey(coverKey("x"))).not.toBeNull();
    for(let motif=0;motif<5;motif++)expect(coverSvg(`${motif}0-${hash32(String(motif)).toString(16).padStart(8,"0")}`)).toMatch(/^<svg[\s\S]*<\/svg>$/);
  });
  it("refuses anything that is not a cover key",()=>{
    expect(coverSvg("99-zz")).toBeNull();
    expect(coverSvg("00-1234567")).toBeNull();
    expect(coverSvg("00-12345678<script>")).toBeNull();
  });
});
