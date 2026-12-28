import {describe,expect,it} from "vitest";
import {AI_ECONOMY_SPECS,ECONOMY_SPECS,HOUSING_SPECS,MONEY_SPECS} from "@/lib/data/dashboard/series-catalog";
import {economyGroups} from "@/lib/mock/shared";
import {ECONOMY_GUIDE} from "./indicator-guide";

const specs=[...ECONOMY_SPECS,...AI_ECONOMY_SPECS,...MONEY_SPECS,...HOUSING_SPECS];

describe("Economy indicator guide",()=>{
  it("covers every card the Economy page can show",()=>{
    const ids=new Set([...Object.values(economyGroups).flat().map((metric)=>metric.id),...specs.map((spec)=>spec.id),"stablecoin-m2"]);
    expect([...ids].filter((id)=>!ECONOMY_GUIDE[id])).toEqual([]);
  });

  it("describes each series card's color the way series-metrics decides it",()=>{
    for(const spec of specs){
      const color=ECONOMY_GUIDE[spec.id].color;
      if(spec.upIsGood===null)expect(color,spec.id).toMatch(/^Always steady/);
      else if(spec.upIsGood)expect(color,spec.id).toMatch(/^Improving when (it rose|output is higher|spending is higher|the economy grew|the growth rate rose)/);
      else expect(color,spec.id).toMatch(/^(Improving when it fell|Weakening when prices are higher)/);
    }
  });

  it("links each card to the series it reads",()=>{
    for(const spec of specs){
      const series=ECONOMY_GUIDE[spec.id].series;
      expect(series?.href,spec.id).toBe(`https://fred.stlouisfed.org/series/${spec.symbol}`);
    }
    expect(ECONOMY_GUIDE["curve"].series).toBeUndefined();
  });
});
