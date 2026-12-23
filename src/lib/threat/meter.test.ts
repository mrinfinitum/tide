import {describe,expect,it} from "vitest";
import {buildMeter,levelFor,sectorPath} from "./meter";
import {THREAT_INDEX_CONFIG} from "./engine";

const levels=THREAT_INDEX_CONFIG.levels;

describe("levelFor",()=>{
  it("matches the engine thresholds",()=>{
    expect(levelFor(0,levels)).toBe("Low");
    expect(levelFor(39.9,levels)).toBe("Guarded");
    expect(levelFor(40,levels)).toBe("Elevated");
    expect(levelFor(80,levels)).toBe("Severe");
  });
});

describe("buildMeter",()=>{
  it("fills every segment whose range starts below the score",()=>{
    const meter=buildMeter(49.7,levels);
    expect(meter.segments).toHaveLength(20);
    expect(meter.segments.filter((segment)=>segment.filled)).toHaveLength(10);
    expect(meter.activeLevel).toBe("Elevated");
  });
  it("fills nothing and reports no level without a score",()=>{
    const meter=buildMeter(null,levels);
    expect(meter.segments.some((segment)=>segment.filled)).toBe(false);
    expect(meter.activeLevel).toBeNull();
  });
  it("clamps out-of-range scores",()=>{
    expect(buildMeter(140,levels).segments.every((segment)=>segment.filled)).toBe(true);
    expect(buildMeter(-5,levels).segments.some((segment)=>segment.filled)).toBe(false);
  });
  it("colours segments by the level band they start in",()=>{
    const meter=buildMeter(0,levels);
    expect(meter.segments[0].level).toBe("Low");
    expect(meter.segments[4].level).toBe("Guarded");
    expect(meter.segments[19].level).toBe("Severe");
  });
  it("draws closed annular sectors",()=>{
    expect(sectorPath(100,100,60,90,135,180)).toMatch(/^M.+A90,90 0 0 1 .+L.+A60,60 0 0 0 .+Z$/);
  });
});
