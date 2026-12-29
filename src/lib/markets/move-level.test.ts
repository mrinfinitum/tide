import {describe,expect,it} from "vitest";
import {moveLevel} from "./move-level";

// Newest first. A steady series with one jump at the front.
const steady=(n:number,step:number)=>Array.from({length:n},(_,i)=>100-i*step);
const withFront=(front:number,rest:number[])=>[front,...rest];

describe("moveLevel",()=>{
  it("calls a move smaller than the series' usual move quiet, either way",()=>{
    const values=steady(60,1); // usual 3-step move is +3 (absolute)
    const flat=withFront(values[0],values); // newest repeats: a move of +2 over 3 steps
    expect(moveLevel(flat,3,"absolute",true)?.level).toBe("quiet");
    expect(moveLevel(flat,3,"absolute",false)?.level).toBe("quiet");
  });
  it("reads direction from upIsGood",()=>{
    const values=withFront(130,steady(60,1)); // newest jumps well above trend
    expect(moveLevel(values,3,"absolute",true)?.level).toBe("favourable");
    expect(moveLevel(values,3,"absolute",false)?.level).toBe("sharp");
  });
  it("separates unfavourable from sharp by the 80th percentile of the series' own moves",()=>{
    // Newest first, built so the one-step moves are [current, 1, 2, ..., 49].
    const build=(current:number)=>{const moves=[current,...Array.from({length:49},(_,i)=>i+1)];const values=[0];for(let i=moves.length-1;i>=0;i--)values.unshift(values[0]+moves[i]);return values;};
    expect(moveLevel(build(30),1,"absolute",false)).toEqual({level:"unfavourable",rank:29/50,samples:50});
    expect(moveLevel(build(45),1,"absolute",false)).toEqual({level:"sharp",rank:44/50,samples:50});
    expect(moveLevel(build(45),1,"absolute",true)?.level).toBe("favourable");
    expect(moveLevel(build(10),1,"absolute",false)?.level).toBe("quiet");
  });
  it("uses percentage changes when asked",()=>{
    const values=withFront(200,steady(60,1));
    const reading=moveLevel(values,3,"percent",true);
    expect(reading?.level).toBe("favourable");
    expect(reading?.rank).toBeGreaterThan(0.9);
  });
  it("returns null without a current change or with too little history",()=>{
    expect(moveLevel([1,2],3,"absolute",true)).toBeNull();
    expect(moveLevel(steady(10,1),3,"absolute",true)).toBeNull();
  });
});
