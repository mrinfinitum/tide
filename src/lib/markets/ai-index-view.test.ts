import {describe,expect,it} from "vitest";
import {buildAiIndexView,indexChange,pointInTime,type IndexObservation} from "./ai-index-view";

const obs=(observationDate:string,value:number,availableAt=`${observationDate}T22:00:00.000Z`):IndexObservation=>({observationDate,availableAt,value});

function dailySeries(start:string,days:number,startValue:number,dailyStep:number){
  const out:IndexObservation[]=[];
  const base=new Date(`${start}T00:00:00Z`).getTime();
  for(let i=0;i<days;i+=1){const date=new Date(base+i*86_400_000).toISOString().slice(0,10);out.push(obs(date,startValue+i*dailyStep));}
  return out;
}

describe("pointInTime",()=>{
  it("drops observations not yet available and sorts ascending",()=>{
    const series=pointInTime([obs("2026-12-02",110),obs("2026-12-01",100),obs("2026-12-03",120,"2026-12-24T00:00:00.000Z")],"2026-12-23T12:00:00.000Z");
    expect(series.map((point)=>point.observationDate)).toEqual(["2026-12-01","2026-12-02"]);
  });
  it("keeps the first (latest revision) value per date",()=>{
    expect(pointInTime([obs("2026-12-01",101),obs("2026-12-01",100)],"2026-12-23T00:00:00.000Z")[0].value).toBe(101);
  });
});

describe("indexChange",()=>{
  const series=[obs("2026-11-20",100),obs("2026-12-19",105),obs("2026-12-22",110)];
  it("computes the one-day change from the previous close",()=>{
    expect(indexChange(series,{key:"1D",days:null})).toEqual({window:"1D",percent:4.76,fromDate:"2026-12-19"});
  });
  it("uses the latest close on or before the window start",()=>{
    expect(indexChange(series,{key:"1M",days:30})).toEqual({window:"1M",percent:10,fromDate:"2026-11-20"});
  });
  it("reports nothing when history does not reach back far enough",()=>{
    expect(indexChange(series,{key:"1Y",days:365}).percent).toBeNull();
  });
  it("reports nothing when the base sits far before the window start",()=>{
    expect(indexChange([obs("2026-09-01",100),obs("2026-12-22",110)],{key:"1M",days:30}).percent).toBeNull();
  });
});

describe("buildAiIndexView",()=>{
  const asOf="2026-12-23T12:00:00.000Z";
  const histories=new Map([
    ["NASDAQ100",dailySeries("2025-12-01",387,1000,2)],
    ["SP500",dailySeries("2025-12-01",387,1000,1)],
  ]);
  const view=buildAiIndexView(histories,asOf);

  it("marks a missing index unavailable without inventing values",()=>{
    const composite=view.indexes.find((index)=>index.symbol==="NASDAQCOM")!;
    expect(composite.status).toBe("unavailable");
    expect(composite.latest).toBeNull();
    expect(composite.changes.every((change)=>change.percent===null)).toBe(true);
  });
  it("reports the latest close and its date",()=>{
    const nasdaq=view.indexes.find((index)=>index.symbol==="NASDAQ100")!;
    expect(nasdaq.latest).toEqual({value:1772,observationDate:"2026-12-22"});
    expect(nasdaq.stale).toBe(false);
  });
  it("measures Nasdaq-100 against the S&P 500 in percentage points",()=>{
    const threeMonth=view.relative.find((item)=>item.window==="3M")!;
    const nasdaq=view.indexes.find((index)=>index.symbol==="NASDAQ100")!.changes.find((change)=>change.window==="3M")!.percent!;
    const sp=view.indexes.find((index)=>index.symbol==="SP500")!.changes.find((change)=>change.window==="3M")!.percent!;
    expect(threeMonth.spreadPoints).toBeCloseTo(nasdaq-sp,2);
    expect(threeMonth.spreadPoints).toBeGreaterThan(0);
  });
  it("rebases both chart series to 100 on a shared date one year back",()=>{
    expect(view.chart.baseDate).toBe("2025-12-22");
    expect(view.chart.nasdaq100[0]).toEqual({date:"2025-12-22",value:100});
    expect(view.chart.sp500[0]).toEqual({date:"2025-12-22",value:100});
  });
  it("flags a series that stopped updating as stale",()=>{
    const old=buildAiIndexView(new Map([["NASDAQ100",[obs("2026-12-01",100),obs("2026-12-10",101)]]]),asOf);
    expect(old.indexes[0].stale).toBe(true);
  });
});
