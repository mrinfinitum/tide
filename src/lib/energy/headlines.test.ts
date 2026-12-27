import {describe,expect,it} from "vitest";
import {energyHeadlines,headlineKey} from "./headlines";

const row=(id:string,title:string,publishedAt="2026-12-25T10:00:00Z")=>({id,title,publishedAt});

describe("energy headlines",()=>{
  it("keeps power stories and drops look-alikes",()=>{
    const rows=[
      row("a","Vistra, Amazon partner with nuclear tech developer to explore new Pa. plant - 90.5 WESA"),
      row("b","Bitcoin miners reach 1.5 GW of AI capacity as one customer dominates - Crypto News"),
      row("c","Anthropic's Claude flags 1968 nuclear flash in Apollo 8 photos - AI Weekly"),
      row("d","From Prompt to Product: How to Model in Autodesk Fusion with Claude - Autodesk"),
      row("e","Magellanic Cloud wins Rs 44.6 lakh order from Nayara Energy for AI surveillance - scanx.trade"),
      row("f","Robots build solar farms as US solar power growth faces labor shortage"),
      row("g","New transformer architecture beats GPT on reasoning"),
      row("h","Data centers push electricity prices up in Virginia"),
    ];
    expect(energyHeadlines(rows,10).map((r)=>r.id).toSorted()).toEqual(["a","b","f","h"]);
  });
  it("shows a syndicated story once, newest first",()=>{
    const rows=[
      row("old","Bloom Energy Is Up 144% This Year - Barchart","2026-12-25T10:00:00Z"),
      row("new","Bloom Energy Is Up 144% This Year - Yahoo Finance","2026-12-26T10:00:00Z"),
      row("other","Utilities sign record power purchase agreements with hyperscalers","2026-12-24T10:00:00Z"),
    ];
    expect(energyHeadlines(rows).map((r)=>r.id)).toEqual(["new","other"]);
    expect(headlineKey("Bloom Energy Is Up 144% This Year - Barchart")).toBe("bloom energy is up 144 this year");
  });
  it("respects the limit",()=>{
    const rows=Array.from({length:9},(_,i)=>row(String(i),`Grid operators warn of power shortages, part ${i}`,`2026-12-2${i}T00:00:00Z`));
    expect(energyHeadlines(rows,6)).toHaveLength(6);
  });
});
