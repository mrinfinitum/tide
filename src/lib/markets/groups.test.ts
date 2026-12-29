import {describe,expect,it} from "vitest";
import {MARKET_GROUPS} from "./groups";
import {marketMetrics} from "@/lib/mock/pages";

describe("market groups",()=>{
  it("names each series once, and only series the Markets page defines",()=>{
    const grouped=MARKET_GROUPS.flatMap((group)=>group.ids);
    expect(new Set(grouped).size).toBe(grouped.length);
    const known=new Set(marketMetrics.map((metric)=>metric.id));
    for(const id of grouped)expect(known.has(id)).toBe(true);
    expect(grouped).toHaveLength(10);
  });
});
