import {describe,expect,it} from "vitest";
import {capexByCompany,capexCompanyMetric,capexTotalMetric,trailingFour,type CapexPoint} from "./capex-metrics";
import {quarterlyCapex,type CapexFact} from "@/lib/data/providers/sec-capex";

const NOW=new Date("2026-12-26T00:00:00Z");
const B=1e9;
/** Calendar quarter ends, newest first, with values in billions. */
function quarters(values:number[],newestEnd="2026-09-30"):CapexPoint[]{
  const ends=["03-31","06-30","09-30","12-31"];
  const [y,m]=newestEnd.split("-").map(Number);let q=Math.floor((m-1)/3),year=y;
  return values.map((v)=>{const point={observationDate:`${year}-${ends[q]}`,value:v*B,availableAt:`${year}-${ends[q]}T23:59:59Z`};if(--q<0){q=3;year--;}return point;});
}

describe("quarterlyCapex",()=>{
  const fact=(start:string,end:string,val:number,filed:string,form="10-Q"):CapexFact=>({start,end,val:val*B,filed,form,accn:`a-${filed}`});
  it("keeps reported quarters and derives the others from year-to-date totals, as first filed",()=>{
    const result=quarterlyCapex([
      fact("2025-07-01","2025-09-30",20,"2025-10-28"),
      fact("2025-07-01","2025-12-31",45,"2026-01-28"),
      fact("2025-07-01","2026-03-31",75,"2026-04-28"),
      fact("2025-07-01","2026-06-30",110,"2026-07-29","10-K"),
      // A later filing restates the first quarter; the first-filed figure stays.
      fact("2025-07-01","2025-09-30",21,"2026-10-28"),
      // Twelve-month figures are not quarters and are not differenced into one.
      fact("2025-10-01","2026-09-30",130,"2026-10-28"),
      fact("2025-10-01","2025-12-31",25,"2026-01-28"),
    ]);
    expect(result.map((q)=>[q.end,q.value/B,q.derived,q.filed])).toEqual([
      ["2025-09-30",20,false,"2025-10-28"],
      ["2025-12-31",25,false,"2026-01-28"],
      ["2026-03-31",30,true,"2026-04-28"],
      ["2026-06-30",35,true,"2026-07-29"],
    ]);
  });
  it("ignores other forms and negative differences",()=>{
    expect(quarterlyCapex([fact("2026-01-01","2026-03-31",5,"2026-04-01","8-K")])).toEqual([]);
    expect(quarterlyCapex([fact("2026-01-01","2026-03-31",10,"2026-04-01"),fact("2026-01-01","2026-06-30",8,"2026-07-01")]).map((q)=>q.end)).toEqual(["2026-03-31"]);
  });
});

describe("capex cards",()=>{
  it("ranks each company's last four quarters and leaves out a company without four",()=>{
    const rows=capexByCompany([{ticker:"A",name:"A"},{ticker:"B",name:"B"},{ticker:"C",name:"C"}],[quarters([10,10,10,10]),quarters([20,20,20,20]),quarters([5,5,5])],NOW);
    expect(rows.map((row)=>[row.name,row.ttm])).toEqual([["B",80*B],["A",40*B]]);
    expect(rows[0].stale).toBe(false);
  });
  it("sums four consecutive quarters and refuses a gap",()=>{
    expect(trailingFour(quarters([10,9,8,7,6,5,4,3]))).toBe(34*B);
    expect(trailingFour(quarters([10,9,8,7,6,5,4,3]),4)).toBe(18*B);
    const gap=quarters([10,9,8,7,6]);gap.splice(2,1);
    expect(trailingFour(gap)).toBeNull();
  });
  it("shows the latest quarter, its change on a year earlier and the last four quarters",()=>{
    const m=capexCompanyMetric({ticker:"MSFT",name:"Microsoft"},quarters([40,35,30,25,20]),NOW)!;
    expect(m.value).toBe("$40B");
    expect(m.change).toBe("+100% on a year earlier");
    expect(m.context).toContain("Last four quarters: $130B.");
    expect(m.trend).toBe("Spending more");
    expect(m.freshness).toBe("fresh");
  });
  it("marks a company stale when no newer quarter arrived in time",()=>{
    expect(capexCompanyMetric({ticker:"X",name:"X"},quarters([10,9,8,7,6],"2026-03-31"),NOW)!.freshness).toBe("stale");
  });
  it("totals every company's last four quarters, or shows nothing if one is incomplete",()=>{
    const total=capexTotalMetric([quarters([10,10,10,10,5,5,5,5]),quarters([20,20,20,20,10,10,10,10])],NOW)!;
    expect(total.value).toBe("$120B");
    expect(total.change).toBe("+100% on the 12 months before");
    expect(capexTotalMetric([quarters([10,10,10,10]),quarters([1,1])],NOW)).toBeNull();
  });
});
