import {describe,expect,it} from "vitest";
import {changeSpark,levelSpark,seriesSpark,sparkGeometry,spreadSpark,thin,withinMonths,yoySpark} from "./sparklines";
import type {SeriesPoint} from "./series-metrics";

/** Monthly points, newest first, ending at `end` (YYYY-MM), with values from `value(i)` where i=0 is the oldest. */
function monthly(end:string,count:number,value:(i:number)=>number):SeriesPoint[]{
  const [y,m]=end.split("-").map(Number);
  return Array.from({length:count},(_,i)=>{const total=y*12+(m-1)-(count-1-i);return {observationDate:`${Math.floor(total/12)}-${String(total%12+1).padStart(2,"0")}-01`,value:value(i)};}).reverse();
}
function daily(endIso:string,count:number,value:(i:number)=>number):SeriesPoint[]{
  const end=Date.parse(`${endIso}T00:00:00Z`);
  return Array.from({length:count},(_,i)=>({observationDate:new Date(end-(count-1-i)*86_400_000).toISOString().slice(0,10),value:value(i)})).reverse();
}

describe("sparklines",()=>{
  it("keeps only the last twelve months, oldest first",()=>{
    const history=monthly("2026-11",30,(i)=>i);
    expect(withinMonths(history)).toHaveLength(13);
    const spark=levelSpark(history,"x")!;
    expect(spark.points[0]).toEqual({date:"2025-11-01",value:17});
    expect(spark.points.at(-1)).toEqual({date:"2026-11-01",value:29});
  });
  it("thins long daily series but keeps the newest point",()=>{
    const points=daily("2026-12-24",365,(i)=>i).reverse().map((p)=>({date:p.observationDate,value:p.value}));
    const thinned=thin(points,60);
    expect(thinned.length).toBeLessThanOrEqual(60);
    expect(thinned.at(-1)).toEqual(points.at(-1));
  });
  it("draws year-over-year growth for an index",()=>{
    // 1% a month, compounding: every year-over-year reading is (1.01^12 − 1) ≈ 12.68%.
    const spark=yoySpark(monthly("2026-11",30,(i)=>100*1.01**i),"monthly","CPI")!;
    expect(spark.points).toHaveLength(13);
    for(const point of spark.points)expect(point.value).toBeCloseTo(12.6825,3);
  });
  it("draws monthly changes and spreads",()=>{
    const jobs=changeSpark(monthly("2026-11",14,(i)=>1000+i*150),"monthly","jobs")!;
    expect(jobs.points.every((p)=>p.value===150)).toBe(true);
    const ten=daily("2026-12-24",30,()=>4.5),two=daily("2026-12-24",30,()=>4.0);
    const curve=spreadSpark(ten,two,"curve",(v)=>v*100)!;
    expect(curve.points.every((p)=>Math.abs(p.value-50)<1e-9)).toBe(true);
  });
  it("leaves the line off when there are too few points",()=>{
    expect(levelSpark(monthly("2026-11",3,(i)=>i),"x")).toBeNull();
    expect(levelSpark(undefined,"x")).toBeNull();
  });
  it("matches the card's quantity for catalogue specs",()=>{
    const history=monthly("2026-11",30,(i)=>100*1.01**i);
    const growth=seriesSpark({id:"g",label:"G",source:"FRED G",frequency:"monthly",kind:"growth",levelFormat:String,upIsGood:true,words:["Up","Down"]},history)!;
    expect(growth.points.at(-1)!.value).toBeCloseTo(12.68,1);
    const level=seriesSpark({id:"l",label:"L",source:"FRED L",frequency:"monthly",kind:"level",format:String,change:{periods:1,unit:"abs",label:"1M"},upIsGood:true,words:["Up","Down"]},history)!;
    expect(level.points.at(-1)!.value).toBeCloseTo(100*1.01**29,6);
  });
  it("computes path geometry inside the box",()=>{
    const geometry=sparkGeometry([1,3,2],100,20,2)!;
    expect(geometry.d).toBe("M2.0 18.0 L50.0 2.0 L98.0 10.0");
    expect(geometry.end).toEqual({x:98,y:10});
    expect(sparkGeometry([5],100,20)).toBeNull();
    expect(sparkGeometry([5,5],100,20)!.d).toBe("M2.0 10.0 L98.0 10.0");
  });
});
