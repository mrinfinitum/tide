import {describe,expect,it} from "vitest";
import {PRIMARY_ENERGY,PRIMARY_ENERGY_SOURCE,PRIMARY_PARTS,PRIMARY_SOURCES,primaryEnergyView} from "./primary-energy";
import {MIX_PARTS} from "./electricity-mix";

describe("US primary energy",()=>{
  it("stores sources that add up to EIA's published total, within net imports of coke and electricity",()=>{
    for(const year of Object.values(PRIMARY_ENERGY)){
      const parts=PRIMARY_SOURCES.reduce((total,key)=>total+year.bySource[key],0);
      expect(Math.abs(year.total-parts)/year.total).toBeLessThan(0.001);
      expect(year.transport.oil+year.transport.gas+year.transport.biomass).toBeCloseTo(year.transport.total,6);
    }
  });
  it("folds every source into exactly one part, with the electricity mix's keys, order and colours",()=>{
    expect(PRIMARY_PARTS.flatMap((part)=>[...part.of]).toSorted()).toEqual([...PRIMARY_SOURCES].toSorted());
    expect(PRIMARY_PARTS.map((p)=>[p.key,p.hue,p.shade])).toEqual(MIX_PARTS.map((p)=>[p.key,p.hue,p.shade]));
  });
  it("shows oil as the largest US source in 2025, mostly burned for transport",()=>{
    const view=primaryEnergyView();
    expect(view.year).toBe(2025);
    const share=(key:string)=>view.parts.find((p)=>p.key===key)!.share;
    expect(share("oil")).toBeCloseTo(37.28,2);
    expect(share("gas")).toBeCloseTo(36.20,2);
    expect(share("coal")).toBeCloseTo(8.93,2);
    expect(view.parts.toSorted((a,b)=>b.share-a.share)[0].key).toBe("oil");
    expect(view.fossil).toBeCloseTo(82.42,2);
    expect(view.fossil+view.lowCarbon).toBeCloseTo(99.97,2);
    expect(view.oilToTransport).toBeCloseTo(69.72,2);
    expect(view.transportFromOil).toBeCloseTo(88.55,2);
    expect(view.parts.find((p)=>p.key==="solar")!.change).toBeCloseTo(1.4999-1.2029,3);
  });
  it("names its source and dates",()=>{
    expect(PRIMARY_ENERGY_SOURCE.consumptionUrl).toMatch(/^https:\/\/www\.eia\.gov\//);
    expect(PRIMARY_ENERGY_SOURCE.retrievedAt>=`${PRIMARY_ENERGY_SOURCE.dataThrough}-01`).toBe(true);
  });
});
