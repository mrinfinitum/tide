import {describe,expect,it} from "vitest";
import {getRecord,latestRecords} from "./records";
import {recordSeal} from "./record-seal";

describe("recordSeal",()=>{
  const item=getRecord("REC-2024-0005")!;
  it("draws the digest digit by digit",()=>{
    const seal=recordSeal(item.record,item.digests.sha256);
    expect(seal.digits).toHaveLength(64);
    expect(seal.digits.map((d)=>d.toString(16)).join("")).toBe(item.digests.sha256);
  });
  it("reads each harm axis as recorded, with unknown as not assessed",()=>{
    const seal=recordSeal(item.record,item.digests.sha256);
    expect(seal.axes.map((a)=>a.key)).toEqual(["physical","economic","legal_regulatory","provenance_integrity"]);
    for(const axis of seal.axes){
      expect(axis.level).toBe(item.record.harms[axis.key]);
      expect(axis.assessed).toBe(axis.level!=="unknown");
    }
    expect(seal.axes.find((a)=>a.level==="material")?.steps).toBe(2);
  });
  it("names the severity tier by its code and place on the scale",()=>{
    for(const {record,digests} of latestRecords()){
      const seal=recordSeal(record,digests.sha256);
      expect(seal.tierCode).toBe(record.taxonomy.severity_tier.slice(0,2));
      expect(seal.tierIndex).toBe(Number(seal.tierCode[1]));
    }
  });
  it("refuses anything but a sha256 hex digest",()=>{
    expect(()=>recordSeal(item.record,"abc")).toThrow();
  });
});
