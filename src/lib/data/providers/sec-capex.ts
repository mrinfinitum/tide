// Quarterly capital spending of the largest AI builders, from their own SEC filings (XBRL company facts, no key).
// "Capital spending" is the cash paid for property and equipment in each company's cash-flow statement, under
// the tag that company uses. Filings report it for a single quarter, year-to-date or for twelve months; quarters
// are taken as reported or derived from consecutive year-to-date figures. Each quarter uses the figure as first
// filed, and is available from that filing date, so later restatements never rewrite what was known when.

export interface CapexCompany{ticker:string;name:string;cik:string;tag:string}
export const CAPEX_COMPANIES:CapexCompany[]=[
  {ticker:"MSFT",name:"Microsoft",cik:"0000789019",tag:"PaymentsToAcquirePropertyPlantAndEquipment"},
  {ticker:"GOOGL",name:"Alphabet",cik:"0001652044",tag:"PaymentsToAcquirePropertyPlantAndEquipment"},
  {ticker:"AMZN",name:"Amazon",cik:"0001018724",tag:"PaymentsToAcquireProductiveAssets"},
  {ticker:"META",name:"Meta",cik:"0001326801",tag:"PaymentsToAcquirePropertyPlantAndEquipment"},
  {ticker:"ORCL",name:"Oracle",cik:"0001341439",tag:"PaymentsToAcquirePropertyPlantAndEquipment"},
];
export const capexSymbol=(ticker:string)=>`SEC_CAPEX_${ticker}`;
export const capexFilingsUrl=(company:CapexCompany)=>`https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${company.cik}&type=10-Q&dateb=&owner=include&count=40`;

/** One reported fact: a cash amount over [start, end], from the filing `accn` filed on `filed`. */
export interface CapexFact{start:string;end:string;val:number;filed:string;form:string;accn:string}
/** One quarter's spending, in US dollars, with the date it became public. */
export interface CapexQuarter{start:string;end:string;value:number;filed:string;derived:boolean}

const DAY=86_400_000;
const days=(start:string,end:string)=>(Date.parse(`${end}T00:00:00Z`)-Date.parse(`${start}T00:00:00Z`))/DAY+1;
const isQuarter=(start:string,end:string)=>{const n=days(start,end);return n>=80&&n<=100;};
const FORMS=new Set(["10-Q","10-K","10-Q/A","10-K/A"]);

/** Quarterly values from a company's facts: reported quarters first, then quarters derived from year-to-date
 *  figures that share a start date (H1 − Q1, 9M − H1, FY − 9M). Each period keeps its first-filed figure. */
export function quarterlyCapex(facts:readonly CapexFact[]):CapexQuarter[]{
  const first=new Map<string,CapexFact>();
  for(const fact of facts){
    if(!FORMS.has(fact.form)||!Number.isFinite(fact.val)||!fact.start||!fact.end)continue;
    const key=`${fact.start}|${fact.end}`;
    const seen=first.get(key);
    if(!seen||fact.filed<seen.filed)first.set(key,fact);
  }
  const quarters=new Map<string,CapexQuarter>();
  for(const fact of first.values())
    if(isQuarter(fact.start,fact.end))quarters.set(fact.end,{start:fact.start,end:fact.end,value:fact.val,filed:fact.filed,derived:false});
  const byStart=new Map<string,CapexFact[]>();
  for(const fact of first.values()){if(days(fact.start,fact.end)>380)continue;const list=byStart.get(fact.start)??[];list.push(fact);byStart.set(fact.start,list);}
  for(const list of byStart.values()){
    list.sort((a,b)=>a.end.localeCompare(b.end));
    for(let i=1;i<list.length;i++){
      const prev=list[i-1],cur=list[i];
      const gapStart=new Date(Date.parse(`${prev.end}T00:00:00Z`)+DAY).toISOString().slice(0,10);
      if(quarters.has(cur.end)||!isQuarter(gapStart,cur.end))continue;
      const value=cur.val-prev.val;
      if(value<0)continue;
      quarters.set(cur.end,{start:gapStart,end:cur.end,value,filed:cur.filed>prev.filed?cur.filed:prev.filed,derived:true});
    }
  }
  return [...quarters.values()].sort((a,b)=>a.end.localeCompare(b.end));
}

/** Facts for one company from SEC's company-concept endpoint. */
export async function fetchCapexFacts(company:CapexCompany):Promise<CapexFact[]>{
  const response=await fetch(`https://data.sec.gov/api/xbrl/companyconcept/CIK${company.cik}/us-gaap/${company.tag}.json`,{
    headers:{"User-Agent":"FrontierDrift-build/1.0 (https://frontierdrift.org)","Accept":"application/json"},cache:"no-store",signal:AbortSignal.timeout(20_000)});
  if(!response.ok)throw new Error(`SEC request failed (${response.status}) for ${company.ticker}`);
  const body=await response.json() as {units?:{USD?:{start?:string;end?:string;val?:number;filed?:string;form?:string;accn?:string}[]}};
  return (body.units?.USD??[]).flatMap((row)=>row.start&&row.end&&typeof row.val==="number"&&row.filed&&row.form&&row.accn
    ?[{start:row.start,end:row.end,val:row.val,filed:row.filed,form:row.form,accn:row.accn}]:[]);
}
