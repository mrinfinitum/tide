import {describe,expect,it} from "vitest";
import {ELECTRICITY_MIX,ELECTRICITY_MIX_SOURCE,MIX_PARTS,MIX_SOURCES,mixView} from "./electricity-mix";

describe("electricity mix",()=>{
  it("stores shares that add up to 100 for every region and year",()=>{
    for(const region of Object.values(ELECTRICITY_MIX))for(const shares of Object.values(region)){
      expect(MIX_SOURCES.reduce((total,key)=>total+shares[key],0)).toBeCloseTo(100,0);
    }
  });
  it("folds every source into exactly one part",()=>{
    expect(MIX_PARTS.flatMap((part)=>[...part.of]).toSorted()).toEqual([...MIX_SOURCES].toSorted());
  });
  it("reads the world's newest mix and the year's changes",()=>{
    const world=mixView("world");
    expect(world.year).toBe(2025);
    expect(world.parts.map((p)=>p.key)).toEqual(["coal","gas","oil","nuclear","hydro","wind","solar","other"]);
    expect(world.parts.find((p)=>p.key==="coal")!.share).toBeCloseTo(32.96,10);
    expect(world.parts.find((p)=>p.key==="solar")!.change).toBeCloseTo(8.75-6.93,10);
    expect(world.parts.find((p)=>p.key==="oil")!.share).toBeCloseTo(2.65,10);
    expect(world.parts.find((p)=>p.key==="other")!.share).toBeCloseTo(2.24+0.28,10);
    expect(world.parts.find((p)=>p.key==="gas")!.label).toBe("Natural gas");
    expect(world.fastest?.key).toBe("solar");
    expect(world.lowCarbon+world.fossil).toBeCloseTo(100,0);
    expect(world.lowCarbon).toBeCloseTo(8.85+13.96+8.54+8.75+2.24+0.28,10);
  });
  it("gives no change when only one year is stored",()=>{
    const view=mixView("us",{...ELECTRICITY_MIX,us:{2025:ELECTRICITY_MIX.us[2025]}});
    expect(view.parts.every((p)=>p.change===null)).toBe(true);
    expect(view.fastest).toBeNull();
  });
  it("dates the stored copy no later than its retrieval",()=>{
    expect(ELECTRICITY_MIX_SOURCE.retrievedAt>=ELECTRICITY_MIX_SOURCE.publishedAt).toBe(true);
    expect(Math.max(...Object.keys(ELECTRICITY_MIX.world).map(Number))).toBeLessThan(Number(ELECTRICITY_MIX_SOURCE.publishedAt.slice(0,4)));
  });
});
