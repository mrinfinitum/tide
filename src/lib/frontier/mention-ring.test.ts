import {describe,expect,it} from "vitest";
import {allocateSegments,buildMentionRing} from "./mention-ring";

describe("allocateSegments",()=>{
  it("splits segments in proportion and always uses all of them",()=>{
    const keys=allocateSegments([{key:"a",total:57},{key:"b",total:17},{key:"c",total:12},{key:"d",total:8},{key:"e",total:6}],48);
    expect(keys).toHaveLength(48);
    const count=(k:string)=>keys.filter((x)=>x===k).length;
    // 48 × 57% = 27.36, 17% = 8.16, 12% = 5.76, 8% = 3.84, 6% = 2.88 → 27 + 8 + 5 + 3 + 2 = 45, three spares to the largest remainders (e, d, c).
    expect([count("a"),count("b"),count("c"),count("d"),count("e")]).toEqual([27,8,6,4,3]);
  });
  it("keeps the input order as contiguous runs",()=>{
    expect(allocateSegments([{key:"x",total:1},{key:"y",total:1}],4)).toEqual(["x","x","y","y"]);
  });
  it("draws nothing when there are no mentions",()=>{
    expect(allocateSegments([{key:"x",total:0}],48)).toEqual([]);
    expect(buildMentionRing([{key:"x",total:0}])).toEqual([]);
  });
  it("ignores negative totals",()=>{
    expect(allocateSegments([{key:"x",total:-5},{key:"y",total:2}],3)).toEqual(["y","y","y"]);
  });
});

describe("buildMentionRing",()=>{
  it("starts at 12 o'clock and gives every segment a path",()=>{
    const ring=buildMentionRing([{key:"a",total:3},{key:"b",total:1}],{segments:8,size:100});
    expect(ring).toHaveLength(8);
    expect(ring[0].key).toBe("a");
    expect(ring.at(-1)!.key).toBe("b");
    // The first segment begins just right of the top centre (x slightly above 50, y near the top edge).
    const [x,y]=ring[0].path.slice(1).split(" ")[0].split(",").map(Number);
    expect(x).toBeGreaterThan(50);
    expect(y).toBeLessThan(5);
  });
});
