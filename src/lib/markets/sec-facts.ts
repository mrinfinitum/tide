// Headline figures for a listed company from its own SEC filings (XBRL "company facts", free, no key).
// Kept free of imports: scripts/fetch-entity-financials.ts loads this file directly with Node.
//
// Each figure is the value as first filed for its period, with the filing that reported it, so a later
// restatement never silently rewrites what the page shows for an older period. Quarters are taken as reported;
// where a filing gives only year-to-date figures (cash-flow lines, and the fourth quarter, which sits inside the
// annual report), the quarter is the difference of two consecutive year-to-date figures and is marked derived.

export type FinancialKey="revenue"|"operatingIncome"|"netIncome"|"researchAndDevelopment"|"capitalSpending";

export const FINANCIAL_METRICS:readonly {key:FinancialKey;label:string;tags:readonly string[]}[]=[
  {key:"revenue",label:"Revenue",tags:["RevenueFromContractWithCustomerExcludingAssessedTax","Revenues","SalesRevenueNet","RevenueFromContractWithCustomerIncludingAssessedTax","Revenue"]},
  {key:"operatingIncome",label:"Operating income",tags:["OperatingIncomeLoss","ProfitLossFromOperatingActivities"]},
  {key:"netIncome",label:"Net income",tags:["NetIncomeLoss","ProfitLoss"]},
  {key:"researchAndDevelopment",label:"Research and development",tags:["ResearchAndDevelopmentExpense","ResearchAndDevelopmentExpenseExcludingAcquiredInProcessCost","ResearchAndDevelopmentExpenseIncludingAcquiredInProcessCost"]},
  {key:"capitalSpending",label:"Capital spending",tags:["PaymentsToAcquirePropertyPlantAndEquipment","PaymentsToAcquireProductiveAssets","PurchaseOfPropertyPlantAndEquipmentClassifiedAsInvestingActivities"]},
];

/** One fact as the SEC publishes it: an amount over [start, end], from filing `accn` (form `form`) filed on `filed`. */
export interface SecFact{start:string;end:string;val:number;filed:string;form:string;accn:string}
/** A figure for one period, with the filing it came from. `derived`: the difference of two year-to-date figures. */
export interface PeriodValue extends SecFact{derived:boolean}

export interface MetricFigures{
  tag:string;
  currency:string;
  quarter:PeriodValue|null;
  quarterYearAgo:PeriodValue|null;
  year:PeriodValue|null;
  yearPrior:PeriodValue|null;
}

export interface CompanyFinancials{
  ticker:string;
  cik:string;
  /** The registrant's name as the SEC records it. */
  name:string;
  metrics:Partial<Record<FinancialKey,MetricFigures>>;
}

const DAY=86_400_000;
const time=(date:string)=>Date.parse(`${date}T00:00:00Z`);
/** Days covered by [start, end], both ends included. */
export const spanDays=(start:string,end:string)=>(time(end)-time(start))/DAY+1;
const isQuarter=(start:string,end:string)=>{const n=spanDays(start,end);return n>=80&&n<=100;};
const isYear=(start:string,end:string)=>{const n=spanDays(start,end);return n>=350&&n<=380;};
const ANNUAL_FORMS=new Set(["10-K","10-K/A","20-F","20-F/A","40-F","40-F/A","10-KT"]);
const PERIODIC_FORMS=new Set([...ANNUAL_FORMS,"10-Q","10-Q/A"]);
const nextDay=(date:string)=>new Date(time(date)+DAY).toISOString().slice(0,10);

/** The first-filed fact for every distinct period, from periodic reports only. */
export function firstFiled(facts:readonly SecFact[]):SecFact[]{
  const first=new Map<string,SecFact>();
  for(const fact of facts){
    if(!PERIODIC_FORMS.has(fact.form)||!Number.isFinite(fact.val)||!fact.start||!fact.end)continue;
    const key=`${fact.start}|${fact.end}`;
    const seen=first.get(key);
    if(!seen||fact.filed<seen.filed||(fact.filed===seen.filed&&fact.accn<seen.accn))first.set(key,fact);
  }
  return [...first.values()];
}

/** Every quarter the facts give: reported three-month figures first, then quarters derived from two year-to-date
 *  figures that share a start (six months less three, nine less six, the year less nine). Losses stay negative. */
export function quarters(facts:readonly SecFact[]):PeriodValue[]{
  const periods=firstFiled(facts);
  const byEnd=new Map<string,PeriodValue>();
  for(const fact of periods)if(isQuarter(fact.start,fact.end))byEnd.set(fact.end,{...fact,derived:false});
  const byStart=new Map<string,SecFact[]>();
  for(const fact of periods){
    if(spanDays(fact.start,fact.end)>380)continue;
    const list=byStart.get(fact.start)??[];list.push(fact);byStart.set(fact.start,list);
  }
  for(const list of byStart.values()){
    list.sort((a,b)=>a.end.localeCompare(b.end));
    for(let i=1;i<list.length;i++){
      const prev=list[i-1],cur=list[i];
      const start=nextDay(prev.end);
      if(byEnd.has(cur.end)||!isQuarter(start,cur.end))continue;
      const later=cur.filed>prev.filed?cur:prev;
      byEnd.set(cur.end,{start,end:cur.end,val:cur.val-prev.val,filed:later.filed,form:later.form,accn:later.accn,derived:true});
    }
  }
  return [...byEnd.values()].sort((a,b)=>a.end.localeCompare(b.end));
}

/** Every full fiscal year the annual reports give, oldest first. */
export function years(facts:readonly SecFact[]):PeriodValue[]{
  return firstFiled(facts).filter((fact)=>ANNUAL_FORMS.has(fact.form)&&isYear(fact.start,fact.end))
    .map((fact)=>({...fact,derived:false})).sort((a,b)=>a.end.localeCompare(b.end));
}

/** The period that ended about a year before `end` (within 10 days), if the list has one. */
export function yearEarlier(list:readonly PeriodValue[],end:string):PeriodValue|null{
  const target=time(end)-365*DAY;
  let best:PeriodValue|null=null;
  for(const item of list){
    const gap=Math.abs(time(item.end)-target);
    if(gap<=10*DAY&&(!best||gap<Math.abs(time(best.end)-target)))best=item;
  }
  return best;
}

/** Percent change from `before` to `after`, or null when the base is zero or the two differ in sign (a swing
 *  from loss to profit has no meaningful percentage). */
export function percentChange(after:number,before:number):number|null{
  if(!Number.isFinite(after)||!Number.isFinite(before)||before===0)return null;
  if(Math.sign(after)!==Math.sign(before)&&after!==0)return null;
  return (after-before)/Math.abs(before)*100;
}

type Units=Record<string,{start?:string;end?:string;val?:number;filed?:string;form?:string;accn?:string}[]>;
/** The body of https://data.sec.gov/api/xbrl/companyfacts/CIK##########.json, as far as this file reads it. */
export interface CompanyFactsBody{entityName?:string;facts?:Record<string,Record<string,{units?:Units}>>}

function factsFor(body:CompanyFactsBody,tag:string):{currency:string;facts:SecFact[]}|null{
  for(const taxonomy of ["us-gaap","ifrs-full"]){
    const units=body.facts?.[taxonomy]?.[tag]?.units;
    if(!units)continue;
    const currency=Object.keys(units).find((unit)=>/^[A-Z]{3}$/.test(unit));
    if(!currency)continue;
    const facts=units[currency].flatMap((row)=>row.start&&row.end&&typeof row.val==="number"&&row.filed&&row.form&&row.accn
      ?[{start:row.start,end:row.end,val:row.val,filed:row.filed,form:row.form,accn:row.accn}]:[]);
    if(facts.length)return {currency,facts};
  }
  return null;
}

/** One metric's figures. Companies change tags over the years, so the tag whose newest period is latest wins,
 *  ties going to the earlier tag in the list. */
export function metricFigures(body:CompanyFactsBody,tags:readonly string[]):MetricFigures|null{
  let chosen:{tag:string;currency:string;facts:SecFact[];newest:string}|null=null;
  for(const tag of tags){
    const found=factsFor(body,tag);
    if(!found)continue;
    const usable=firstFiled(found.facts);
    if(!usable.length)continue;
    const newest=usable.reduce((max,fact)=>fact.end>max?fact.end:max,"");
    if(!chosen||newest>chosen.newest)chosen={tag,...found,newest};
  }
  if(!chosen)return null;
  const q=quarters(chosen.facts),y=years(chosen.facts);
  const quarter=q.at(-1)??null,year=y.at(-1)??null;
  return {
    tag:chosen.tag,currency:chosen.currency,
    quarter,quarterYearAgo:quarter?yearEarlier(q,quarter.end):null,
    year,yearPrior:year?yearEarlier(y,year.end):null,
  };
}

/** The end of the newest period a metric's figures cover. */
const newestEnd=(figures:MetricFigures)=>[figures.quarter?.end??"",figures.year?.end??""].reduce((a,b)=>a>b?a:b);

/** A metric whose newest figure is more than this many days older than the company's newest is left out: the
 *  company has stopped reporting that line (or moved it to a tag this file does not read), and an old figure
 *  beside current ones would read as current. */
export const DROP_METRIC_AFTER_DAYS=200;

export function companyFinancials(body:CompanyFactsBody,ticker:string,cik:string):CompanyFinancials{
  const found:[FinancialKey,MetricFigures][]=[];
  for(const metric of FINANCIAL_METRICS){
    const figures=metricFigures(body,metric.tags);
    if(figures)found.push([metric.key,figures]);
  }
  const latest=found.reduce((max,[,figures])=>{const end=newestEnd(figures);return end>max?end:max;},"");
  const metrics:Partial<Record<FinancialKey,MetricFigures>>={};
  for(const [key,figures] of found)if(spanDays(newestEnd(figures),latest)-1<=DROP_METRIC_AFTER_DAYS)metrics[key]=figures;
  return {ticker,cik,name:body.entityName??ticker,metrics};
}

/** One row of the Tracker's financials table: a metric's latest quarter, its change on the same quarter a year
 *  earlier, and the latest full year. Values stay in the filing's currency and units. */
export interface FinancialRow{
  key:FinancialKey;
  label:string;
  currency:string;
  quarter:PeriodValue|null;
  quarterChange:number|null;
  year:PeriodValue|null;
  yearChange:number|null;
  /** Set when the figure crossed zero since a year earlier, where a percentage would mislead. */
  quarterSwing:Swing;
  yearSwing:Swing;
}

export type Swing="to-positive"|"to-negative"|null;
/** Which way a figure crossed zero between two periods, if it did. */
export function swing(after:number,before:number):Swing{
  if(before<0&&after>0)return "to-positive";
  if(before>0&&after<0)return "to-negative";
  return null;
}

export function financialRows(company:CompanyFinancials):FinancialRow[]{
  return FINANCIAL_METRICS.flatMap((metric)=>{
    const figures=company.metrics[metric.key];
    if(!figures)return [];
    return [{
      key:metric.key,label:metric.label,currency:figures.currency,
      quarter:figures.quarter,
      quarterChange:figures.quarter&&figures.quarterYearAgo?percentChange(figures.quarter.val,figures.quarterYearAgo.val):null,
      year:figures.year,
      yearChange:figures.year&&figures.yearPrior?percentChange(figures.year.val,figures.yearPrior.val):null,
      quarterSwing:figures.quarter&&figures.quarterYearAgo?swing(figures.quarter.val,figures.quarterYearAgo.val):null,
      yearSwing:figures.year&&figures.yearPrior?swing(figures.year.val,figures.yearPrior.val):null,
    }];
  });
}

/** The newest period end and filing date across a company's figures, for the "as filed" line and staleness. */
export function latestFiling(company:CompanyFinancials):{periodEnd:string;filed:string}|null{
  let periodEnd="",filed="";
  for(const figures of Object.values(company.metrics)){
    for(const value of [figures?.quarter,figures?.year]){
      if(!value)continue;
      if(value.end>periodEnd)periodEnd=value.end;
      if(value.filed>filed)filed=value.filed;
    }
  }
  return periodEnd?{periodEnd,filed}:null;
}

/** Companies file a quarterly report within about 40–45 days of a quarter's end (90 for an annual report); a
 *  newest period that ended more than this many days ago means a filing is overdue or was not read. */
export const FINANCIALS_STALE_AFTER_DAYS=150;
export function financialsStale(company:CompanyFinancials,now:Date):boolean{
  const latest=latestFiling(company);
  return !latest||(now.getTime()-time(latest.periodEnd))/DAY>FINANCIALS_STALE_AFTER_DAYS;
}

/** The SEC's folder for one filing, from the company's CIK and the filing's accession number. */
export const filingUrl=(cik:string,accn:string)=>`https://www.sec.gov/Archives/edgar/data/${Number(cik)}/${accn.replace(/-/g,"")}/`;
