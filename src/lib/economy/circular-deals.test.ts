import {describe,expect,it} from "vitest";
import {citationProblem} from "@/lib/sources/citations";
import {bindingDeals,companiesInDeals,companyDeals,companyFlows,flowShares,dealDate,dealLoops,dealsBySize,hubNodes,ringEdges,ringNodes,totalsByKind,usdShort,type Deal} from "./circular-deals";
import {CIRCULARITY_WARNINGS,DEALS,DEALS_CHECKED_AT,DEAL_COMPANIES,HUB_COMPANIES,NVIDIA_TOP_CUSTOMERS,RING_COMPANIES} from "./circular-deals-data";

const d=(id:string,from:string,to:string,kind:Deal["kind"],amountUsd:number|null,extra:Partial<Deal>={}):Deal=>({id,from,to,kind,what:"x",amountUsd,upTo:false,announced:"2026-01-01",status:"s",binding:true,confirmation:"reported",sources:[],...extra});

describe("deal maths",()=>{
  const deals=[d("a","n","o","investment",30e9),d("b","n","o","investment",105e9,{upTo:true}),d("c","o","n","spending",null),d("e","o","m","spending",250e9),d("f","m","o","investment",null),d("g","x","y","investment",5e9)];
  it("sums one company's deals each way, counting undisclosed ones and ceilings apart",()=>{
    const o=companyDeals("o",deals);
    expect([o.paysOut,o.receives]).toEqual([250e9,135e9]);
    expect([o.paysUndisclosed,o.receivesUndisclosed]).toEqual([1,1]);
    expect([o.paysUpTo,o.receivesUpTo]).toEqual([false,true]);
    expect(o.deals.map((deal)=>deal.id)).toEqual(["e","b","a","c","f"]);
    expect(companyDeals("nobody",deals).deals).toEqual([]);
  });
  it("finds loops where money goes both ways, largest first",()=>{
    const loops=dealLoops(deals);
    expect(loops.map((l)=>`${l.investor}>${l.recipient}`)).toEqual(["m>o","n>o"]);
    const no=loops.find((l)=>l.investor==="n")!;
    expect(no.invested).toBe(135e9);
    expect(no.investedUpTo).toBe(true);
    expect(no.spentBack).toBe(0);
    expect(no.deals.map((x)=>x.id)).toEqual(["a","b","c"]);
  });
  it("totals by company and by kind, counting only disclosed amounts",()=>{
    const flows=companyFlows([{key:"o",name:"O",role:"AI lab"}],deals);
    expect(flows[0]).toEqual({key:"o",received:135e9,committed:250e9});
    expect(totalsByKind(deals)).toEqual({investment:140e9,spending:250e9});
  });
  it("splits the disclosed money into shares that add to one, and counts the companies",()=>{
    const shares=flowShares({investment:140e9,spending:250e9});
    expect(shares.investment).toBeCloseTo(140/390,10);
    expect(shares.investment+shares.spending).toBeCloseTo(1,10);
    expect(flowShares({investment:0,spending:0})).toEqual({investment:0,spending:0});
    expect(companiesInDeals(deals)).toBe(5);
  });
  it("sorts deals with a figure by size",()=>expect(dealsBySize(deals).map((x)=>x.id)).toEqual(["e","b","a","g"]));
  it("drops non-binding deals",()=>expect(bindingDeals([d("loi","n","o","investment",100e9,{binding:false}),deals[0]]).map((x)=>x.id)).toEqual(["a"]));
  it("formats money and dates",()=>{
    expect(usdShort(100e9)).toBe("$100B");expect(usdShort(6.3e9)).toBe("$6.3B");expect(usdShort(1.4e12)).toBe("$1.4T");expect(usdShort(500e6)).toBe("$500M");expect(usdShort(58.1e9)).toBe("$58.1B");expect(usdShort(4.952e9)).toBe("$5B");
    expect(dealDate("2026-02-27")).toBe("Feb 27, 2026");expect(dealDate("2026-02")).toBe("Feb 2026");
  });
  it("places ring nodes from the top and bends two-way arrows apart",()=>{
    const nodes=ringNodes(["a","b","c","d"],100,100,50);
    expect(nodes[0]).toMatchObject({x:100,y:50});
    const edges=ringEdges(nodes,[d("1","a","c","investment",10),d("2","c","a","spending",5)]);
    expect(edges).toHaveLength(2);
    expect(edges[0].d).not.toBe(edges[1].d);
    expect(edges[0].width).toBeGreaterThan(edges[1].width);
  });
  it("stops an arrow just outside a sized node's circle, and `inset` short of an unsized one",()=>{
    const nodes=[...ringNodes(["a"],0,0,100),...hubNodes([{key:"h",angle:90}],0,0,0,40)];
    const [edge]=ringEdges(nodes,[d("1","a","h","investment",10)],{inset:20,gap:5});
    const [,sx,sy]=edge.d.match(/^M(-?[\d.]+) (-?[\d.]+)/)!.map(Number);
    const [ex,ey]=edge.d.trim().split(" ").slice(-2).map(Number);
    expect(Math.hypot(sx-0,sy+100)).toBeCloseTo(20,0);
    expect(Math.hypot(ex,ey)).toBeCloseTo(45,0);
  });
});

describe("the deal data",()=>{
  const keys=new Set(DEAL_COMPANIES.map((c)=>c.key));
  it("meets the sourcing bar on every deal and warning",()=>{
    for(const deal of DEALS)expect(citationProblem(deal.sources,deal.confirmation,DEALS_CHECKED_AT),deal.id).toBeNull();
    for(const w of CIRCULARITY_WARNINGS)expect(citationProblem([w.source],"unverified",DEALS_CHECKED_AT),w.who).toBeNull();
    for(const q of NVIDIA_TOP_CUSTOMERS.quarters)expect(q.source.primary).toBe(true);
  });
  it("names only listed companies, with unique ids and valid dates",()=>{
    expect(new Set(DEALS.map((x)=>x.id)).size).toBe(DEALS.length);
    for(const deal of DEALS){
      expect(keys.has(deal.from)&&keys.has(deal.to),deal.id).toBe(true);
      expect(deal.announced,deal.id).toMatch(/^\d{4}-\d{2}(-\d{2})?$/);
      expect(deal.announced<=DEALS_CHECKED_AT).toBe(true);
    }
    for(const key of [...RING_COMPANIES,...HUB_COMPANIES.map((h)=>h.key)])expect(keys.has(key)).toBe(true);
  });
  it("keeps the never-signed Nvidia–OpenAI letter of intent out of the charts",()=>{
    const loi=DEALS.find((x)=>x.id==="nvidia-openai-loi")!;
    expect(loi.binding).toBe(false);
    expect(bindingDeals(DEALS)).not.toContain(loi);
  });
  it("adds up Anthropic's IPO placement to the $26.0B in its prospectus",()=>{
    expect(DEALS.filter((x)=>x.id.endsWith("-anthropic-ipo")).reduce((s,x)=>s+x.amountUsd!,0)).toBe(26e9);
  });
});
