// Index-level view of the AI-heavy part of the market, built from stored FRED observations.
// Pure and deterministic: every figure is reproducible from the observations passed in.

export interface IndexObservation {
  observationDate:string;
  availableAt:string;
  value:number;
}

export const AI_INDEXES=[
  {symbol:"NASDAQ100",label:"Nasdaq-100",note:"The 100 largest non-financial Nasdaq companies, where most AI-exposed megacaps sit."},
  {symbol:"NASDAQCOM",label:"Nasdaq Composite",note:"Every Nasdaq-listed stock, a broader read on technology pricing."},
  {symbol:"SP500",label:"S&P 500",note:"The broad U.S. large-cap market, used as the comparison baseline."},
] as const;
export type AiIndexSymbol=(typeof AI_INDEXES)[number]["symbol"];

export const CHANGE_WINDOWS=[
  {key:"1D",days:null},
  {key:"1M",days:30},
  {key:"3M",days:91},
  {key:"1Y",days:365},
] as const;
export type ChangeWindow=(typeof CHANGE_WINDOWS)[number]["key"];

/** Daily index closes count as stale after this many days without a new observation. */
export const INDEX_STALE_AFTER_DAYS=5;
const DAY_MS=86_400_000;

export interface IndexChange {
  window:ChangeWindow;
  percent:number|null;
  fromDate:string|null;
}

export interface IndexSummary {
  symbol:AiIndexSymbol;
  label:string;
  note:string;
  status:"live"|"unavailable";
  latest:{value:number;observationDate:string}|null;
  changes:IndexChange[];
  stale:boolean;
}

export interface RelativePerformance {
  window:ChangeWindow;
  /** Nasdaq-100 change minus S&P 500 change, in percentage points. */
  spreadPoints:number|null;
}

export interface ChartPoint {
  date:string;
  value:number;
}

export interface AiIndexView {
  asOf:string;
  indexes:IndexSummary[];
  relative:RelativePerformance[];
  /** One year of closes rebased to 100 at the first common date. */
  chart:{nasdaq100:ChartPoint[];sp500:ChartPoint[];baseDate:string|null};
}

const round=(value:number,digits=2)=>Number(value.toFixed(digits));

/** Ascending, point-in-time series: only observations available at asOf, one per date. */
export function pointInTime(observations:readonly IndexObservation[]|undefined,asOf:string):IndexObservation[]{
  if(!observations)return[];
  const byDate=new Map<string,IndexObservation>();
  for(const observation of observations){
    if(observation.availableAt>asOf||!Number.isFinite(observation.value))continue;
    if(!byDate.has(observation.observationDate))byDate.set(observation.observationDate,observation);
  }
  return [...byDate.values()].sort((a,b)=>a.observationDate.localeCompare(b.observationDate));
}

/** Latest observation on or before the given date. */
function onOrBefore(series:readonly IndexObservation[],date:string):IndexObservation|null{
  for(let index=series.length-1;index>=0;index-=1)if(series[index].observationDate<=date)return series[index];
  return null;
}

function shiftDate(date:string,days:number){
  return new Date(new Date(`${date}T00:00:00Z`).getTime()-days*DAY_MS).toISOString().slice(0,10);
}

export function indexChange(series:readonly IndexObservation[],window:(typeof CHANGE_WINDOWS)[number]):IndexChange{
  const latest=series.at(-1);
  if(!latest)return {window:window.key,percent:null,fromDate:null};
  const base=window.days===null?series.at(-2)??null:onOrBefore(series,shiftDate(latest.observationDate,window.days));
  // A base too far before the target date means the history has a gap; report nothing rather than a misleading change.
  if(!base||base===latest||base.value===0)return {window:window.key,percent:null,fromDate:null};
  if(window.days!==null){
    const gapDays=(new Date(`${shiftDate(latest.observationDate,window.days)}T00:00:00Z`).getTime()-new Date(`${base.observationDate}T00:00:00Z`).getTime())/DAY_MS;
    if(gapDays>INDEX_STALE_AFTER_DAYS)return {window:window.key,percent:null,fromDate:null};
  }
  return {window:window.key,percent:round((latest.value/base.value-1)*100),fromDate:base.observationDate};
}

function rebased(series:readonly IndexObservation[],baseDate:string):ChartPoint[]{
  const base=series.find((point)=>point.observationDate===baseDate);
  if(!base||base.value===0)return[];
  return series.filter((point)=>point.observationDate>=baseDate).map((point)=>({date:point.observationDate,value:round(point.value/base.value*100)}));
}

export function buildAiIndexView(histories:ReadonlyMap<string,readonly IndexObservation[]>,asOf:string):AiIndexView{
  const series=new Map(AI_INDEXES.map((definition)=>[definition.symbol,pointInTime(histories.get(definition.symbol),asOf)]));
  const asOfDate=asOf.slice(0,10);

  const indexes=AI_INDEXES.map((definition):IndexSummary=>{
    const points=series.get(definition.symbol)!;
    const latest=points.at(-1);
    if(!latest)return {...definition,status:"unavailable",latest:null,changes:CHANGE_WINDOWS.map((window)=>({window:window.key,percent:null,fromDate:null})),stale:false};
    const ageDays=(new Date(`${asOfDate}T00:00:00Z`).getTime()-new Date(`${latest.observationDate}T00:00:00Z`).getTime())/DAY_MS;
    return {...definition,status:"live",latest:{value:latest.value,observationDate:latest.observationDate},changes:CHANGE_WINDOWS.map((window)=>indexChange(points,window)),stale:ageDays>INDEX_STALE_AFTER_DAYS};
  });

  const byWindow=(symbol:AiIndexSymbol,window:ChangeWindow)=>indexes.find((index)=>index.symbol===symbol)?.changes.find((change)=>change.window===window)?.percent??null;
  const relative=CHANGE_WINDOWS.filter((window)=>window.days!==null).map((window):RelativePerformance=>{
    const tech=byWindow("NASDAQ100",window.key),broad=byWindow("SP500",window.key);
    return {window:window.key,spreadPoints:tech===null||broad===null?null:round(tech-broad)};
  });

  const nasdaq=series.get("NASDAQ100")!,sp=series.get("SP500")!;
  const latestCommon=[nasdaq.at(-1)?.observationDate,sp.at(-1)?.observationDate].filter(Boolean).sort()[0];
  let baseDate:string|null=null;
  if(latestCommon){
    const spDates=new Set(sp.map((point)=>point.observationDate));
    const start=shiftDate(latestCommon,365);
    baseDate=nasdaq.find((point)=>point.observationDate>=start&&spDates.has(point.observationDate))?.observationDate??null;
  }
  return {asOf,indexes,relative,chart:baseDate?{nasdaq100:rebased(nasdaq,baseDate),sp500:rebased(sp,baseDate),baseDate}:{nasdaq100:[],sp500:[],baseDate:null}};
}
