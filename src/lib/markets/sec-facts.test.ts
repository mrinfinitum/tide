import {describe,expect,it} from "vitest";
import financials from "@/lib/frontier/entity-financials.json";
import {LISTINGS,listingFor} from "@/lib/frontier/entity-markets";
import {companyFinancials,financialRows,financialsStale,firstFiled,latestFiling,percentChange,quarters,swing,years,yearEarlier,filingUrl,type CompanyFactsBody,type CompanyFinancials,type SecFact} from "./sec-facts";

const fact=(start:string,end:string,val:number,filed:string,form="10-Q",accn=`acc-${filed}`):SecFact=>({start,end,val,filed,form,accn});

describe("firstFiled",()=>{
  it("keeps the earliest filing for each period and ignores non-periodic forms",()=>{
    const result=firstFiled([
      fact("2025-01-01","2025-03-31",100,"2025-05-01"),
      fact("2025-01-01","2025-03-31",105,"2026-05-01"),
      fact("2025-01-01","2025-03-31",90,"2025-04-01","8-K"),
    ]);
    expect(result).toHaveLength(1);
    expect(result[0].val).toBe(100);
  });
});

describe("quarters",()=>{
  it("takes reported quarters as they are and derives the rest from year-to-date figures, losses included",()=>{
    const facts=[
      fact("2025-01-01","2025-03-31",-10,"2025-05-01"),
      fact("2025-01-01","2025-06-30",-25,"2025-08-01"),
      fact("2025-01-01","2025-09-30",-30,"2025-11-01"),
      fact("2025-01-01","2025-12-31",-20,"2026-02-01","10-K"),
    ];
    const q=quarters(facts);
    expect(q.map((item)=>[item.end,item.val,item.derived])).toEqual([
      ["2025-03-31",-10,false],
      ["2025-06-30",-15,true],
      ["2025-09-30",-5,true],
      ["2025-12-31",10,true],
    ]);
    expect(q[3].form).toBe("10-K");
    expect(q[3].start).toBe("2025-10-01");
  });
  it("prefers a reported quarter over a derived one",()=>{
    const q=quarters([
      fact("2025-01-01","2025-03-31",10,"2025-05-01"),
      fact("2025-01-01","2025-06-30",25,"2025-08-01"),
      fact("2025-04-01","2025-06-30",14,"2025-08-01"),
    ]);
    expect(q.find((item)=>item.end==="2025-06-30")).toMatchObject({val:14,derived:false});
  });
});

describe("years and yearEarlier",()=>{
  it("keeps only full fiscal years from annual reports",()=>{
    const y=years([
      fact("2024-07-01","2025-06-30",200,"2025-07-30","10-K"),
      fact("2025-07-01","2026-06-30",240,"2026-07-29","10-K"),
      fact("2025-07-01","2026-03-31",170,"2026-04-29","10-Q"),
    ]);
    expect(y.map((item)=>item.val)).toEqual([200,240]);
    expect(yearEarlier(y,"2026-06-30")?.val).toBe(200);
    expect(yearEarlier(y,"2026-01-31")).toBeNull();
  });
  it("matches fiscal years that end on a weekday a few days apart",()=>{
    const y=years([
      fact("2024-09-29","2025-09-27",416,"2025-10-31","10-K"),
      fact("2025-09-28","2026-09-26",479,"2026-11-03","10-K"),
    ]);
    expect(yearEarlier(y,"2026-09-26")?.val).toBe(416);
  });
});

describe("percentChange",()=>{
  it("measures change against the size of the base",()=>{
    expect(percentChange(120,100)).toBeCloseTo(20);
    expect(percentChange(-12,-10)).toBeCloseTo(-20);
  });
  it("gives no percentage for a zero base or a swing between loss and profit",()=>{
    expect(percentChange(5,0)).toBeNull();
    expect(percentChange(5,-3)).toBeNull();
    expect(percentChange(-5,3)).toBeNull();
    expect(percentChange(0,3)).toBeCloseTo(-100);
  });
  it("names a swing across zero instead",()=>{
    expect(swing(4.4,-1.05)).toBe("to-positive");
    expect(swing(-2,3)).toBe("to-negative");
    expect(swing(5,3)).toBeNull();
  });
});

describe("companyFinancials",()=>{
  const usd=(rows:SecFact[])=>({units:{USD:rows}});
  const body:CompanyFactsBody={entityName:"Example Corp",facts:{"us-gaap":{
    Revenues:usd([fact("2020-01-01","2020-12-31",50,"2021-02-01","10-K")]),
    RevenueFromContractWithCustomerExcludingAssessedTax:usd([
      fact("2025-07-01","2025-09-30",80,"2025-10-30"),
      fact("2026-07-01","2026-09-30",100,"2026-10-29"),
      fact("2025-01-01","2025-12-31",300,"2026-02-01","10-K"),
      fact("2024-01-01","2024-12-31",250,"2025-02-01","10-K"),
    ]),
    PaymentsToAcquirePropertyPlantAndEquipment:usd([fact("2022-01-01","2022-12-31",9,"2023-02-01","10-K")]),
  }}};
  const company=companyFinancials(body,"EXM","0000000001");
  it("picks the tag with the newest figures",()=>{
    expect(company.metrics.revenue?.tag).toBe("RevenueFromContractWithCustomerExcludingAssessedTax");
  });
  it("drops a line the company stopped reporting",()=>{
    expect(company.metrics.capitalSpending).toBeUndefined();
  });
  it("builds rows with the change on a year earlier",()=>{
    const [row]=financialRows(company);
    expect(row.quarter?.val).toBe(100);
    expect(row.quarterChange).toBeCloseTo(25);
    expect(row.year?.val).toBe(300);
    expect(row.yearChange).toBeCloseTo(20);
  });
  it("dates the newest filing and flags figures that are overdue",()=>{
    expect(latestFiling(company)).toEqual({periodEnd:"2026-09-30",filed:"2026-10-29"});
    expect(financialsStale(company,new Date("2026-12-27T00:00:00Z"))).toBe(false);
    expect(financialsStale(company,new Date("2027-04-01T00:00:00Z"))).toBe(true);
  });
  it("links the filing's folder on the SEC site",()=>{
    expect(filingUrl("0001045810","0001045810-26-000123")).toBe("https://www.sec.gov/Archives/edgar/data/1045810/000104581026000123/");
  });
});

describe("stored figures",()=>{
  const stored=financials.companies as unknown as Record<string,CompanyFinancials>;
  it("cover every listing, each with its filing for every figure",()=>{
    expect(Object.keys(stored).sort()).toEqual(Object.keys(LISTINGS).sort());
    for(const company of Object.values(stored))
      for(const figures of Object.values(company.metrics))
        for(const value of [figures?.quarter,figures?.quarterYearAgo,figures?.year,figures?.yearPrior])
          if(value)expect(value.accn&&value.filed&&value.form).toBeTruthy();
  });
  it("match published results",()=>{
    // Apple's fourth fiscal quarter of 2025 (to 27 September 2025): revenue $102.466bn, 10-K filed 31 October 2025.
    expect(stored.AAPL.metrics.revenue?.quarterYearAgo?.val).toBe(102_466_000_000);
    // Nvidia's third quarter of fiscal 2026 (to 26 October 2025): revenue $57.006bn.
    expect(stored.NVDA.metrics.revenue?.quarterYearAgo?.val).toBe(57_006_000_000);
  });
  it("map people, products and companies to a listing",()=>{
    expect(listingFor("jensen-huang")).toMatchObject({relation:"leads",listing:{ticker:"NVDA"}});
    expect(listingFor("waymo")).toMatchObject({relation:"parent",listing:{ticker:"GOOGL"}});
    expect(listingFor("spacex")).toMatchObject({relation:"self",listing:{ticker:"SPCX"}});
    expect(listingFor("sam-altman")).toBeNull();
  });
});
