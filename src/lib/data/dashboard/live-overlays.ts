import "server-only";
import type { MetricDatum } from "@/lib/types/domain";
import { economyGroups } from "@/lib/mock/shared";
import { marketMetrics } from "@/lib/mock/pages";
import { absoluteChange, annualizedPercentageChange, percentageChange } from "@/lib/scoring/calculations";
import { interpretInflation, interpretLabor } from "@/lib/scoring/interpretation";
import {getFredHistoriesCached} from "@/lib/data/cached-reads";
import type {StoredFredObservation} from "@/lib/data/repositories/fred-observations";
import { calculateLiveScores } from "@/lib/scoring/live-scores";
import {moveLevel} from "@/lib/markets/move-level";
import { sourcedGroups, sourcedOnly } from "@/lib/data/dashboard/sourced";
import type { CalculatedScore } from "@/lib/scoring/engine";
import {seriesMetric,type SeriesSpec} from "@/lib/data/dashboard/series-metrics";
import {AI_ECONOMY_SPECS,AI_SPECS,ECONOMY_SPECS,ENERGY_DEMAND_SPECS,ENERGY_FUEL_SPECS,ENERGY_GRID_SPECS,ENERGY_MATERIAL_SPECS,ENERGY_PRICE_SPECS,HOUSING_SPECS,MONEY_SPECS} from "@/lib/data/dashboard/series-catalog";
import {ENERGY_MOVER_SPECS,ENERGY_MOVER_YOY_SPECS} from "@/lib/energy/mover-catalog";
import {GRID_SYMBOL,gridUse,type GridUse} from "@/lib/energy/grid";
import {changeSpark,levelSpark,seriesSpark,spreadSpark,yoySpark} from "@/lib/data/dashboard/sparklines";
import {weeklyMovers,yoyHistory,type Mover} from "@/lib/economy/movers";
import {MOVER_SPECS,MOVER_YOY_SPECS} from "@/lib/economy/mover-catalog";
import {STABLECOIN_SUPPLY_SYMBOL,stablecoinShareMetric} from "@/lib/stablecoins/m2-share";
import {capexByCompany,capexCompanyMetric,capexTotalMetric,type CapexByCompany} from "@/lib/data/dashboard/capex-metrics";
import {CAPEX_COMPANIES,capexSymbol} from "@/lib/data/providers/sec-capex";

type Histories = Map<string, StoredFredObservation[]>;
const formatNumber = (value: number, digits = 1) => value.toFixed(digits).replace(/\.0$/, "");
const formatPercent = (value: number | null, digits = 1) => value === null ? "Unavailable" : `${value >= 0 ? "+" : ""}${formatNumber(value, digits)}%`;
const formatPercentValue = (value: number | null, digits = 1) => value === null ? "Unavailable" : `${formatNumber(value, digits)}%`;
const formatLevelPercent = (value: number) => `${formatNumber(value, 2)}%`;
const formatPp = (value: number | null) => value === null ? "Unavailable" : `${value >= 0 ? "+" : ""}${formatNumber(value, 2)} pp`;
const formatBp = (value: number | null) => value === null ? "Unavailable" : `${value >= 0 ? "+" : ""}${Math.round(value * 100)} bp`;
const latest = (histories: Histories, symbol: string) => histories.get(symbol)?.[0];
const at = (histories: Histories, symbol: string, offset: number) => histories.get(symbol)?.[offset];
const absAt = (histories: Histories, symbol: string, offset: number) => absoluteChange(latest(histories, symbol)?.value, at(histories, symbol, offset)?.value);
const pctAt = (histories: Histories, symbol: string, offset: number) => percentageChange(latest(histories, symbol)?.value, at(histories, symbol, offset)?.value);
const yoyAt = (history: StoredFredObservation[] | undefined, offset = 0) => percentageChange(history?.[offset]?.value, history?.[offset + 12]?.value);
const annualizedThreeMonthAt = (history: StoredFredObservation[] | undefined, offset = 0) => {
  const current = history?.[offset]?.value; const previous = history?.[offset + 3]?.value;
  return annualizedPercentageChange(current, previous, 4);
};
const source = (observation: StoredFredObservation) => ({ source:"FRED", observedAt:observation.observationDate });
const trendFromChange = (change: number | null, positiveWhenUp = true) => ({ direction: change === null || Math.abs(change) < 0.0001 ? "flat" as const : change > 0 ? "up" as const : "down" as const, tone: change === null ? "neutral" as const : (change > 0) === positiveWhenUp ? "positive" as const : "negative" as const });

function cloneGroups() { return Object.fromEntries(Object.entries(economyGroups).map(([key, values]) => [key, values.map((item) => ({...item}))])); }
function updateMetric(metrics: MetricDatum[], id: string, values: Partial<MetricDatum>) { const metric = metrics.find((item) => item.id === id); if (metric) Object.assign(metric, values); }
function inflationView(history: StoredFredObservation[] | undefined) {
  const current = history?.[0]; const yoy = yoyAt(history); const priorYoy = yoyAt(history, 3); const annualized = annualizedThreeMonthAt(history); const priorAnnualized = annualizedThreeMonthAt(history, 3);
  const state = interpretInflation(absoluteChange(yoy, priorYoy), absoluteChange(annualized, priorAnnualized));
  return { current, yoy, mom:percentageChange(history?.[0]?.value, history?.[1]?.value), state, threeMonthsAgo:priorYoy, sixMonthsAgo:yoyAt(history, 6) };
}

const ECONOMY_CORE_SYMBOLS=["CPIAUCSL","CPILFESL","PCEPI","PCEPILFE","UNRATE","PAYEMS","ICSA","EFFR","DGS2","DGS10",...ECONOMY_SPECS.map((spec)=>spec.symbol)];

/** The five core pillars (Inflation, Labor, Growth, Rates, Consumer) from stored histories, each card with a
 *  twelve-month sparkline of the quantity it shows. Cards no observation updated are dropped by sourcedGroups. */
function buildEconomyGroups(histories:Histories,now:Date):Record<string,MetricDatum[]>{
  const groups=cloneGroups();
  for(const [id,symbol,label] of [["cpi","CPIAUCSL","Headline CPI"],["core-cpi","CPILFESL","Core CPI"],["pce","PCEPI","Headline PCE"],["core-pce","PCEPILFE","Core PCE"]]){const history=histories.get(symbol);const view=inflationView(history);if(view.current)updateMetric(groups.Inflation,id,{value:formatPercentValue(view.yoy),change:`${formatPercent(view.mom)} MoM`,trend:view.state,direction:view.state==="COOLING"?"down":view.state==="ACCELERATING"?"up":"flat",tone:view.state==="COOLING"?"positive":view.state==="ACCELERATING"?"negative":"neutral",context:`3M ago ${formatPercentValue(view.threeMonthsAgo)} · 6M ago ${formatPercentValue(view.sixMonthsAgo)}`,...source(view.current),spark:yoySpark(history,"monthly",`${label}, year-over-year %, last 12 months`)??undefined});}
  const unrate=latest(histories,"UNRATE");const unrate3m=absAt(histories,"UNRATE",3);if(unrate)updateMetric(groups.Labor,"unrate",{value:formatLevelPercent(unrate.value),change:`${formatPp(unrate3m)} 3M`,trend:interpretLabor(unrate3m),...trendFromChange(unrate3m,false),context:`${formatPp(absAt(histories,"UNRATE",1))} 1M · ${formatPp(absAt(histories,"UNRATE",12))} 12M`,...source(unrate),spark:levelSpark(histories.get("UNRATE"),"Unemployment rate %, last 12 months")??undefined});
  const payroll=latest(histories,"PAYEMS");const payrollGrowth=absAt(histories,"PAYEMS",1);if(payroll)updateMetric(groups.Labor,"payrolls",{value:`${Math.round(payrollGrowth??0)}K`,change:"Latest monthly change",trend:(payrollGrowth??0)>100?"Expanding":"Slowing",...trendFromChange(payrollGrowth,true),...source(payroll),spark:changeSpark(histories.get("PAYEMS"),"monthly","Jobs added each month, thousands, last 12 months")??undefined});
  const claims=latest(histories,"ICSA");const claims3m=absAt(histories,"ICSA",13);if(claims)updateMetric(groups.Labor,"claims",{value:`${Math.round(claims.value/1000)}K`,change:`${formatNumber((claims3m??0)/1000)}K 3M`,trend:(claims3m??0)>0?"Rising":"Falling",...trendFromChange(claims3m,false),...source(claims),spark:levelSpark(histories.get("ICSA"),"Initial claims, thousands, last 12 months",(v)=>v/1000)??undefined});
  for(const [id,symbol,label] of [["effr","EFFR","Fed funds rate"],["dgs2","DGS2","2-year yield"],["dgs10","DGS10","10-year yield"]]){const obs=latest(histories,symbol);const change=absAt(histories,symbol,21);if(obs)updateMetric(groups.Rates,id,{value:formatLevelPercent(obs.value),change:`${formatBp(change)} 1M`,trend:(change??0)<0?"Easing":"Rising",...trendFromChange(change,false),...source(obs),spark:levelSpark(histories.get(symbol),`${label} %, last 12 months`)??undefined});}
  const dgs10=latest(histories,"DGS10"),dgs2=latest(histories,"DGS2");if(dgs10&&dgs2){const curve=(dgs10.value-dgs2.value)*100;updateMetric(groups.Rates,"curve",{value:`${curve>=0?"+":""}${Math.round(curve)} bp`,change:"Current spread",trend:curve>=0?"Positive":"Inverted",direction:curve>=0?"up":"down",tone:curve>=0?"neutral":"negative",source:"FRED",observedAt:dgs10.observationDate,spark:spreadSpark(histories.get("DGS10"),histories.get("DGS2"),"10-year minus 2-year yield, bp, last 12 months",(v)=>v*100)??undefined});}
  for(const spec of ECONOMY_SPECS){const history=histories.get(spec.symbol);const metric=seriesMetric(spec,history,now);if(metric)updateMetric(groups[spec.group]??[],spec.id,{...metric,spark:seriesSpark(spec,history)??undefined});}
  return sourcedGroups(groups);
}

/** Cards for a list of catalog specs, with sparklines; a series with no stored observation is left off. */
function specCards(specs:readonly (SeriesSpec&{symbol:string})[],histories:Histories,now:Date):MetricDatum[]{
  return specs.flatMap((spec)=>{const history=histories.get(spec.symbol);const metric=seriesMetric(spec,history,now);return metric?[{...metric,spark:seriesSpark(spec,history)??undefined}]:[];});
}

export interface EconomyHub{
  /** The five core pillars; the brief is read from these alone, as before. */
  core:Record<string,MetricDatum[]>;
  aiEconomy:MetricDatum[];
  money:MetricDatum[];
  housing:MetricDatum[];
  /** Stablecoin supply as a share of M2, when both series have observations (see lib/stablecoins/m2-share.ts). */
  stablecoinShare:MetricDatum|null;
  movers:Mover[];
  error:string|null;
}

/** Everything the Economy page shows from stored series, in one query. */
export async function loadEconomyHub(now=new Date()):Promise<EconomyHub>{
  const extra=[...AI_ECONOMY_SPECS,...MONEY_SPECS,...HOUSING_SPECS].map((spec)=>spec.symbol);
  const moverSymbols=[...MOVER_SPECS,...MOVER_YOY_SPECS].map((spec)=>spec.symbol);
  const symbols=[...new Set([...ECONOMY_CORE_SYMBOLS,...extra,...moverSymbols,STABLECOIN_SUPPLY_SYMBOL])];
  const {histories,error}=await getFredHistoriesCached(symbols,"2024-01-01");
  const movers=weeklyMovers([
    ...MOVER_SPECS.map((spec)=>({spec,history:histories.get(spec.symbol)})),
    ...MOVER_YOY_SPECS.map((spec)=>({spec,history:yoyHistory(histories.get(spec.symbol),spec.frequency)})),
  ],now);
  return {
    core:buildEconomyGroups(histories,now),
    aiEconomy:specCards(AI_ECONOMY_SPECS,histories,now),
    money:specCards(MONEY_SPECS,histories,now),
    housing:specCards(HOUSING_SPECS,histories,now),
    stablecoinShare:stablecoinShareMetric(histories.get(STABLECOIN_SUPPLY_SYMBOL),histories.get("M2SL"),now),
    movers,
    error:histories.size?null:error,
  };
}

/** Cards from official series only; a series with no stored observation is left off. */
async function specMetrics(specs:readonly (SeriesSpec&{symbol:string})[],since:string):Promise<MetricDatum[]>{
  const {histories}=await getFredHistoriesCached(specs.map((spec)=>spec.symbol),since);
  const now=new Date();
  return specs.flatMap((spec)=>{const metric=seriesMetric(spec,histories.get(spec.symbol),now);return metric?[metric]:[];});
}

export async function loadAiEconomy():Promise<{capex:MetricDatum[];industry:MetricDatum[];byCompany:CapexByCompany[]}>{
  const symbols=CAPEX_COMPANIES.map((company)=>capexSymbol(company.ticker));
  const [{histories},industry]=await Promise.all([getFredHistoriesCached(symbols,"2023-01-01"),specMetrics(AI_SPECS,"2024-01-01")]);
  const now=new Date();
  const perCompany=CAPEX_COMPANIES.map((company)=>histories.get(capexSymbol(company.ticker)));
  const companies=CAPEX_COMPANIES.flatMap((company,i)=>{const metric=capexCompanyMetric(company,perCompany[i],now);return metric?[metric]:[];});
  const total=capexTotalMetric(perCompany,now);
  return {capex:total?[total,...companies]:companies,industry,byCompany:capexByCompany(CAPEX_COMPANIES,perCompany,now)};
}

export interface EnergyHub{
  /** The page's pillars in order, each with its cards; an empty pillar is left out by the page. */
  pillars:{group:string;lede:string;metrics:MetricDatum[]}[];
  movers:Mover[];
  /** Share of US grid capacity in use, the hero gauge (see lib/energy/grid.ts). */
  grid:GridUse|null;
  error:string|null;
}

/** Everything the Energy page shows from stored series, in one query: the AI demand pulling on power (Big Tech
 *  capital spending from SEC filings, hosting and chips), electricity prices, fuels, the grid, and what it is built from. */
export async function loadEnergyHub(now=new Date()):Promise<EnergyHub>{
  const capexSymbols=CAPEX_COMPANIES.map((company)=>capexSymbol(company.ticker));
  const specs=[...ENERGY_DEMAND_SPECS,...ENERGY_PRICE_SPECS,...ENERGY_FUEL_SPECS,...ENERGY_GRID_SPECS,...ENERGY_MATERIAL_SPECS];
  const moverSymbols=[...ENERGY_MOVER_SPECS,...ENERGY_MOVER_YOY_SPECS].map((spec)=>spec.symbol);
  const symbols=[...new Set([...capexSymbols,...specs.map((spec)=>spec.symbol),...moverSymbols,GRID_SYMBOL])];
  const {histories,error}=await getFredHistoriesCached(symbols,"2023-01-01");
  const capex=capexTotalMetric(CAPEX_COMPANIES.map((company)=>histories.get(capexSymbol(company.ticker))),now);
  const demand=[...(capex?[{...capex,label:"Big Tech AI capital spending",context:`${capex.context} Microsoft, Alphabet, Amazon, Meta and Oracle: the money building data centers that run on electricity.`}]:[]),...specCards(ENERGY_DEMAND_SPECS,histories,now)];
  const movers=weeklyMovers([
    ...ENERGY_MOVER_SPECS.map((spec)=>({spec,history:histories.get(spec.symbol)})),
    ...ENERGY_MOVER_YOY_SPECS.map((spec)=>({spec,history:yoyHistory(histories.get(spec.symbol),spec.frequency)})),
  ],now,6);
  return {
    pillars:[
      {group:"AI demand",lede:"The money pulling on the grid: what the largest AI builders spend on data centers, and the hosting and chip industries those buildings hold.",metrics:demand},
      {group:"Electricity prices",lede:"What power costs for households, businesses and industry, and what delivering it costs.",metrics:specCards(ENERGY_PRICE_SPECS,histories,now)},
      {group:"Fuels",lede:"The prices of what power plants burn or split: gas, oil, coal and uranium.",metrics:specCards(ENERGY_FUEL_SPECS,histories,now)},
      {group:"Grid and build-out",lede:"How hard the grid is working, how much is being built, and who builds it.",metrics:specCards(ENERGY_GRID_SPECS,histories,now)},
      {group:"Equipment and metals",lede:"What new power plants, lines and data centers are built from. Transformer prices are the bottleneck most often named.",metrics:specCards(ENERGY_MATERIAL_SPECS,histories,now)},
    ],
    movers,
    grid:gridUse(histories.get(GRID_SYMBOL),now),
    error:histories.size?null:error,
  };
}

export async function loadMarketPageData(): Promise<{metrics:MetricDatum[];riskScore:CalculatedScore|null;financialScore:CalculatedScore|null}> {
  const metrics=marketMetrics.map((item)=>({...item}));const {histories}=await getFredHistoriesCached(["VIXCLS","DGS2","DGS10","DFII10","SP500","NASDAQCOM","DTWEXBGS","BAMLH0A0HYM2","DCOILWTICO","PCOPPUSDM"],"2024-01-01");
  const vix=latest(histories,"VIXCLS");const vix3m=absAt(histories,"VIXCLS",66);if(vix)updateMetric(metrics,"vix",{value:formatNumber(vix.value,1),change:`${vix3m!==null&&vix3m>=0?"+":""}${formatNumber(vix3m??0,1)} 3M`,trend:(vix3m??0)<0?"Easing":"Rising",...trendFromChange(vix3m,false),...source(vix)});
  for(const [id,symbol] of [["dgs2","DGS2"],["dgs10","DGS10"],["real-yield","DFII10"]]){const obs=latest(histories,symbol);const change=absAt(histories,symbol,66);if(obs)updateMetric(metrics,id,{value:formatLevelPercent(obs.value),change:`${formatBp(change)} 3M`,trend:(change??0)<0?"Easing":"Rising",...trendFromChange(change,false),...source(obs)});}
  for(const [id,symbol] of [["spx","SP500"],["ndx","NASDAQCOM"]]){const obs=latest(histories,symbol);const change=pctAt(histories,symbol,66);if(obs)updateMetric(metrics,id,{value:Math.round(obs.value).toLocaleString("en-US"),change:`${formatPercent(change)} 3M`,trend:(change??0)>0?"Improving":"Weakening",...trendFromChange(change,true),...source(obs)});}
  const dollar=latest(histories,"DTWEXBGS");const dollar3m=pctAt(histories,"DTWEXBGS",66);if(dollar)updateMetric(metrics,"dxy",{label:"Broad U.S. Dollar",value:formatNumber(dollar.value,1),change:`${formatPercent(dollar3m)} 3M`,trend:(dollar3m??0)<0?"Weakening":"Strengthening",...trendFromChange(dollar3m,false),...source(dollar)});
  const credit=latest(histories,"BAMLH0A0HYM2");const credit3m=absAt(histories,"BAMLH0A0HYM2",66);if(credit)updateMetric(metrics,"hy",{value:`${Math.round(credit.value*100)} bp`,change:`${formatBp(credit3m)} 3M`,trend:(credit3m??0)<0?"Easing":"Widening",...trendFromChange(credit3m,false),...source(credit)});
  const oil=latest(histories,"DCOILWTICO");const oil3m=pctAt(histories,"DCOILWTICO",66);if(oil)updateMetric(metrics,"oil",{value:`$${formatNumber(oil.value,2)}`,change:`${formatPercent(oil3m)} 3M`,trend:(oil3m??0)>0?"Rising":"Falling",...trendFromChange(oil3m,true),...source(oil)});
  const copper=latest(histories,"PCOPPUSDM");const copper3m=pctAt(histories,"PCOPPUSDM",3);if(copper)updateMetric(metrics,"copper",{value:`$${Math.round(copper.value).toLocaleString("en-US")}/t`,change:`${formatPercent(copper3m)} 3M`,trend:(copper3m??0)>0?"Improving":"Weakening",...trendFromChange(copper3m,true),...source(copper)});
  // Each series' move level and twelve-month line, measured exactly as its 3M change above (same offset, same kind
  // of change, same favourable direction as its tone).
  const moves:[id:string,symbol:string,offset:number,kind:"percent"|"absolute",upIsGood:boolean,label:string,scale?:(value:number)=>number][]=[
    ["spx","SP500",66,"percent",true,"S&P 500, daily close"],["ndx","NASDAQCOM",66,"percent",true,"Nasdaq Composite, daily close"],
    ["vix","VIXCLS",66,"absolute",false,"VIX, daily close"],["hy","BAMLH0A0HYM2",66,"absolute",false,"High-yield spread, basis points",(value)=>value*100],
    ["dgs2","DGS2",66,"absolute",false,"2-year Treasury yield %"],["dgs10","DGS10",66,"absolute",false,"10-year Treasury yield %"],["real-yield","DFII10",66,"absolute",false,"10-year real yield %"],
    ["dxy","DTWEXBGS",66,"percent",false,"Broad dollar index"],["oil","DCOILWTICO",66,"percent",true,"WTI oil, $ a barrel"],["copper","PCOPPUSDM",3,"percent",true,"Copper, $ a tonne, monthly"],
  ];
  for(const [id,symbol,offset,kind,upIsGood,label,scale] of moves){const history=histories.get(symbol);const move=moveLevel(history?.map((point)=>point.value)??[],offset,kind,upIsGood);updateMetric(metrics,id,{...(move?{move}:{}),spark:levelSpark(history,`${label}, last 12 months`,scale)??undefined});}
  const scores=calculateLiveScores(histories);return {metrics:sourcedOnly(metrics),riskScore:scores.risk??null,financialScore:scores.financial??null};
}
