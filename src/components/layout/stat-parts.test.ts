import {describe,expect,it} from "vitest";
import {statParts} from "./stat-parts";

describe("statParts",()=>{
  it("splits currency, figure and unit without changing the text",()=>{
    expect(statParts("$710B")).toEqual({lead:"$",figure:"710",unit:"B"});
    expect(statParts("19.4¢/kWh")).toEqual({lead:"",figure:"19.4",unit:"¢/kWh"});
    expect(statParts("43%")).toEqual({lead:"",figure:"43",unit:"%"});
    expect(statParts("526×")).toEqual({lead:"",figure:"526",unit:"×"});
  });
  it("keeps signs and grouping with the figure",()=>{
    expect(statParts("−1.2%")).toEqual({lead:"",figure:"−1.2",unit:"%"});
    expect(statParts("+9.1%")).toEqual({lead:"",figure:"+9.1",unit:"%"});
    expect(statParts("2,738")).toEqual({lead:"",figure:"2,738",unit:""});
    expect(statParts("~459")).toEqual({lead:"~",figure:"459",unit:""});
    expect(statParts("6/6")).toEqual({lead:"",figure:"6",unit:"/6"});
  });
  it("returns null for values that are not numbers, such as the missing-data dash",()=>{
    expect(statParts("—")).toBeNull();
    expect(statParts("High")).toBeNull();
    expect(statParts("")).toBeNull();
  });
  it("loses no characters",()=>{
    for(const value of ["$243B","0.728","3/3","$58.1B"]){
      const parts=statParts(value)!;
      expect(parts.lead+parts.figure+parts.unit).toBe(value);
    }
  });
});
