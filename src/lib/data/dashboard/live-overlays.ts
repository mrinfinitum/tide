import "server-only";
import type { TodayDashboard } from "@/lib/types/dashboard";
import type { MetricDatum, SnapshotRow } from "@/lib/types/domain";
import { todayDashboard } from "@/lib/mock/today";
import { economyGroups, snapshot } from "@/lib/mock/shared";
import { housingMetrics, liquidityMetrics, marketMetrics } from "@/lib/mock/pages";
import { absoluteChange, annualizedPercentageChange, percentageChange } from "@/lib/scoring/calculations";
import { interpretInflation, interpretLabor, interpretLiquidity } from "@/lib/scoring/interpretation";
import {getFredHistoriesCached} from "@/lib/data/cached-reads";
import type {StoredFredObservation} from "@/lib/data/repositories/fred-observations";
import { calculateLiveScores } from "@/lib/scoring/live-scores";
import {moveLevel} from "@/lib/markets/move-level";
import { sourcedGroups, sourcedOnly } from "@/lib/data/dashboard/sourced";
import type { CalculatedScore } from "@/lib/scoring/engine";
import {getLatestBtcSpot} from "@/lib/data/dashboard/bitcoin-live";
import {calculateCapitalFlowDatasets} from "@/lib/flows/live";
import type {CapitalFlowMeaning,FlowDatum,Timeframe} from "@/lib/types/domain";
import {calculateInternationalLiquidityMetrics,INTERNATIONAL_LIQUIDITY_SYMBOLS} from "@/lib/liquidity/international";
import {seriesMetric,type SeriesSpec} from "@/lib/data/dashboard/series-metrics";
import {AI_ECONOMY_SPECS,AI_SPECS,ECONOMY_SPECS,ENERGY_DEMAND_SPECS,ENERGY_FUEL_SPECS,ENERGY_GRID_SPECS,ENERGY_MATERIAL_SPECS,ENERGY_PRICE_SPECS,HOUSING_SPECS,MONEY_SPECS,POWER_SPECS} from "@/lib/data/dashboard/series-catalog";
import {ENERGY_MOVER_SPECS,ENERGY_MOVER_YOY_SPECS} from "@/lib/energy/mover-catalog";
import {GRID_SYMBOL,gridUse,type GridUse} from "@/lib/energy/grid";
import {changeSpark,levelSpark,seriesSpark,spreadSpark,yoySpark} from "@/lib/data/dashboard/sparklines";
import {weeklyMovers,yoyHistory,type Mover} from "@/lib/economy/movers";
import {MOVER_SPECS,MOVER_YOY_SPECS} from "@/lib/economy/mover-catalog";
import {STABLECOIN_SUPPLY_SYMBOL,stablecoinShareMetric} from "@/lib/stablecoins/m2-share";
import {capexByCompany,capexCompanyMetric,capexTotalMetric,type CapexByCompany} from "@/lib/data/dashboard/capex-metrics";
import {CAPEX_COMPANIES,capexSymbol} from "@/lib/data/providers/sec-capex";

type Histories = Map<string, StoredFredObservation[]>;
const TODAY_SYMBOLS = ["EFFR","DGS2","DGS10","DFII10","M2SL","WALCL","WTREGEN","RRPONTSYD","VIXCLS","UNRATE","PAYEMS","ICSA","CPIAUCSL","CPILFESL","PCEPILFE","MORTGAGE30US","HOUST","PERMIT","SP500","NASDAQCOM","DTWEXBGS","BAMLH0A0HYM2","PCOPPUSDM","CORE_STABLECOIN_MCAP","BTC_PRICE_USD_CM","BTC_MVRV","BTC_EXCHANGE_SUPPLY"] as const;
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
const sourceLabel = (observation: StoredFredObservation) => `FRED · ${observation.observationDate}`;
const trendFromChange = (change: number | null, positiveWhenUp = true) => ({ direction: change === null || Math.abs(change) < 0.0001 ? "flat" as const : change > 0 ? "up" as const : "down" as const, tone: change === null ? "neutral" as const : (change > 0) === positiveWhenUp ? "positive" as const : "negative" as const });

function cloneGroups() { return Object.fromEntries(Object.entries(economyGroups).map(([key, values]) => [key, values.map((item) => ({...item}))])); }
function updateMetric(metrics: MetricDatum[], id: string, values: Partial<MetricDatum>) { const metric = metrics.find((item) => item.id === id); if (metric) Object.assign(metric, values); }
function updateRow(rows: SnapshotRow[], indicator: string, values: Partial<SnapshotRow>, observation?: StoredFredObservation) { const row = rows.find((item) => item.indicator === indicator); if (row) Object.assign(row, values, observation ? source(observation) : {}); }
function inflationView(history: StoredFredObservation[] | undefined) {
  const current = history?.[0]; const yoy = yoyAt(history); const priorYoy = yoyAt(history, 3); const annualized = annualizedThreeMonthAt(history); const priorAnnualized = annualizedThreeMonthAt(history, 3);
  const state = interpretInflation(absoluteChange(yoy, priorYoy), absoluteChange(annualized, priorAnnualized));
  return { current, yoy, mom:percentageChange(history?.[0]?.value, history?.[1]?.value), state, threeMonthsAgo:priorYoy, sixMonthsAgo:yoyAt(history, 6) };
}

export async function loadTodayDashboard(): Promise<{ dashboard: TodayDashboard; rows: SnapshotRow[]; btcOpportunity:CalculatedScore|null; capitalFlows:Record<Timeframe,FlowDatum[]>; capitalFlowMeanings:Record<Timeframe,CapitalFlowMeaning> }> {
  const [{histories,error},btcSpot]=await Promise.all([getFredHistoriesCached(TODAY_SYMBOLS,"2024-01-01"),getLatestBtcSpot()]);
  const dashboard: TodayDashboard = { ...todayDashboard, regime:{...todayDashboard.regime}, tides:todayDashboard.tides.map((tide) => ({...tide})) };
  const rows = snapshot.map((row) => ({ ...row }));
  const live = [...histories.values()].flatMap((history) => history[0] ? [history[0]] : []);
  const capitalFlowData=calculateCapitalFlowDatasets(histories);
  const capitalFlows=capitalFlowData.today;
  const capitalFlowMeanings=capitalFlowData.meanings;
  if (!live.length) return { dashboard:{...dashboard, dataStatus:error ? "Live data unavailable · typed mock fallback" : "Typed mock dataset"}, rows, btcOpportunity:null, capitalFlows, capitalFlowMeanings };
  dashboard.asOf = `Live observations through ${live.map((item) => item.observationDate).sort().at(-1)} · deterministic scores`;
  dashboard.dataStatus = `${histories.size} live indicator series · seven explainable scores live`;

  const cpi = inflationView(histories.get("CPIAUCSL")); const coreCpi = inflationView(histories.get("CPILFESL"));
  const inflation = dashboard.tides.find((tide) => tide.id === "inflation");
  if (inflation && cpi.current && coreCpi.current) { inflation.state=cpi.state; inflation.direction=cpi.state === "ACCELERATING" ? "up" : cpi.state === "COOLING" ? "down" : "flat"; inflation.tone=cpi.state === "COOLING" ? "positive" : cpi.state === "ACCELERATING" ? "negative" : "neutral"; inflation.detail=`Headline ${formatPercentValue(cpi.yoy)} · Core ${formatPercentValue(coreCpi.yoy)}`; inflation.source=sourceLabel(cpi.current); }
  const m2 = latest(histories,"M2SL"); const m2Yoy = yoyAt(histories.get("M2SL")); const m2Roc = pctAt(histories,"M2SL",3); const liquidityState=interpretLiquidity(m2Yoy,m2Roc);
  const liquidity = dashboard.tides.find((tide) => tide.id === "liquidity");
  if (liquidity && m2) { liquidity.state=liquidityState; liquidity.direction=liquidityState === "EXPANDING" ? "up" : liquidityState === "CONTRACTING" ? "down" : "flat"; liquidity.tone=liquidityState === "EXPANDING" ? "positive" : liquidityState === "CONTRACTING" ? "negative" : "neutral"; liquidity.detail=`M2 ${formatPercent(m2Yoy)} YoY · 3M ${formatPercent(m2Roc)}`; liquidity.source=sourceLabel(m2); }
  const unrate=latest(histories,"UNRATE"); const unrate3m=absAt(histories,"UNRATE",3); const laborState=interpretLabor(unrate3m); const labor=dashboard.tides.find((tide)=>tide.id==="labor");
  if(labor&&unrate){labor.state=laborState;labor.direction=unrate3m!==null&&unrate3m>0?"down":"flat";labor.tone=laborState==="SOFTENING"?"negative":"neutral";labor.detail=`Unemployment ${formatLevelPercent(unrate.value)} · 3M ${formatPp(unrate3m)}`;labor.source=sourceLabel(unrate);}
  const mortgage=latest(histories,"MORTGAGE30US"); const mortgage3m=absAt(histories,"MORTGAGE30US",13); const housing=dashboard.tides.find((tide)=>tide.id==="housing");
  if(housing&&mortgage){housing.detail=`Mortgage ${formatLevelPercent(mortgage.value)} · 3M ${formatBp(mortgage3m)}`;housing.source=sourceLabel(mortgage);}

  const rateRows: [string,string,number,number,number][]=[["Fed Funds Rate","EFFR",7,90,365],["10Y Treasury","DGS10",5,66,252],["10Y Real Yield","DFII10",5,66,252]];
  for(const [label,symbol,shortOffset,threeMonthOffset,yearOffset] of rateRows){const obs=latest(histories,symbol);const threeMonth=absAt(histories,symbol,threeMonthOffset);if(obs)updateRow(rows,label,{current:formatLevelPercent(obs.value),shortChange:formatBp(absAt(histories,symbol,shortOffset)),threeMonth:formatBp(threeMonth),twelveMonth:formatBp(absAt(histories,symbol,yearOffset)),trend:(threeMonth??0)<0?"Easing":"Rising",impact:(threeMonth??0)<0?"positive":"negative"},obs);}
  if(cpi.current)updateRow(rows,"CPI",{current:formatPercentValue(cpi.yoy),shortChange:formatPercent(cpi.mom),threeMonth:formatPp(absoluteChange(cpi.yoy,cpi.threeMonthsAgo)),twelveMonth:formatPp(absoluteChange(cpi.yoy,yoyAt(histories.get("CPIAUCSL"),12))),trend:cpi.state,impact:cpi.state==="COOLING"?"positive":"negative"},cpi.current);
  if(coreCpi.current)updateRow(rows,"Core CPI",{current:formatPercentValue(coreCpi.yoy),shortChange:formatPercent(coreCpi.mom),threeMonth:formatPp(absoluteChange(coreCpi.yoy,coreCpi.threeMonthsAgo)),twelveMonth:formatPp(absoluteChange(coreCpi.yoy,yoyAt(histories.get("CPILFESL"),12))),trend:coreCpi.state,impact:coreCpi.state==="COOLING"?"positive":"negative"},coreCpi.current);
  const corePce=inflationView(histories.get("PCEPILFE"));if(corePce.current)updateRow(rows,"Core PCE",{current:formatPercentValue(corePce.yoy),shortChange:formatPercent(corePce.mom),threeMonth:formatPp(absoluteChange(corePce.yoy,corePce.threeMonthsAgo)),twelveMonth:formatPp(absoluteChange(corePce.yoy,yoyAt(histories.get("PCEPILFE"),12))),trend:corePce.state,impact:corePce.state==="COOLING"?"positive":"negative"},corePce.current);
  if(unrate)updateRow(rows,"Unemployment",{current:formatLevelPercent(unrate.value),shortChange:formatPp(absAt(histories,"UNRATE",1)),threeMonth:formatPp(unrate3m),twelveMonth:formatPp(absAt(histories,"UNRATE",12)),trend:laborState,impact:laborState==="SOFTENING"?"negative":"neutral"},unrate);
  const claims=latest(histories,"ICSA");if(claims)updateRow(rows,"Initial Claims",{current:`${Math.round(claims.value/1000)}K`,shortChange:`${formatNumber((absAt(histories,"ICSA",1)??0)/1000)}K`,threeMonth:`${formatNumber((absAt(histories,"ICSA",13)??0)/1000)}K`,twelveMonth:`${formatNumber((absAt(histories,"ICSA",52)??0)/1000)}K`,trend:(absAt(histories,"ICSA",13)??0)>0?"Rising":"Falling",impact:(absAt(histories,"ICSA",13)??0)>0?"negative":"positive"},claims);
  const payrollHistory=histories.get("PAYEMS");const payroll=payrollHistory?.[0];const payrollGrowth=absAt(histories,"PAYEMS",1);const priorYearGrowth=absoluteChange(payrollHistory?.[12]?.value,payrollHistory?.[13]?.value);if(payroll)updateRow(rows,"Payroll Growth",{current:`${Math.round(payrollGrowth??0)}K`,shortChange:"Latest month",threeMonth:`${Math.round((absAt(histories,"PAYEMS",3)??0)/3)}K avg`,twelveMonth:`${Math.round(absoluteChange(payrollGrowth,priorYearGrowth)??0)}K`,trend:(payrollGrowth??0)>100?"Expanding":"Slowing",impact:(payrollGrowth??0)>100?"positive":"negative"},payroll);
  if(mortgage)updateRow(rows,"30Y Mortgage",{current:formatLevelPercent(mortgage.value),shortChange:formatBp(absAt(histories,"MORTGAGE30US",1)),threeMonth:formatBp(mortgage3m),twelveMonth:formatBp(absAt(histories,"MORTGAGE30US",52)),trend:(mortgage3m??0)<0?"Improving":"Tight",impact:(mortgage3m??0)<0?"positive":"negative"},mortgage);
  const starts=latest(histories,"HOUST");if(starts)updateRow(rows,"Housing Starts",{current:`${formatNumber(starts.value/1000,2)}M`,shortChange:formatPercent(pctAt(histories,"HOUST",1)),threeMonth:formatPercent(pctAt(histories,"HOUST",3)),twelveMonth:formatPercent(pctAt(histories,"HOUST",12)),trend:(pctAt(histories,"HOUST",3)??0)>0?"Improving":"Softening",impact:(pctAt(histories,"HOUST",3)??0)>0?"positive":"negative"},starts);
  if(btcSpot)updateRow(rows,"Bitcoin",{current:`$${Math.round(btcSpot.price).toLocaleString("en-US")}`,shortChange:"Current spot",threeMonth:"See Bitcoin page",twelveMonth:"See Bitcoin page",trend:"Live",impact:"neutral",source:"Coinbase",observedAt:btcSpot.priceDate.slice(0,10)});
  const scores=calculateLiveScores(histories);for(const key of ["liquidity","inflation","labor","housing","risk"] as const){const score=scores[key];const tide=dashboard.tides.find((item)=>item.id===key);if(score&&tide){tide.score=score.score;tide.state=score.state;tide.tone=score.tone;tide.direction=score.tone==="positive"?"up":score.tone==="negative"?"down":"flat";tide.scoreSource=`Live score v${score.version}`;tide.scoreConfidence=score.confidence;}}
  const economic=scores["economic-tide"];if(economic)dashboard.regime={label:economic.state,description:economic.description,confidence:Math.round(economic.confidence*100),tone:economic.tone,score:economic.score,version:economic.version,isLive:true};
  return {dashboard,rows,btcOpportunity:scores["btc-opportunity"]??null,capitalFlows,capitalFlowMeanings};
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

export async function loadEconomyGroups(): Promise<Record<string, MetricDatum[]>> {
  const {histories}=await getFredHistoriesCached(ECONOMY_CORE_SYMBOLS,"2024-01-01");
  return buildEconomyGroups(histories,new Date());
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

export const loadPowerMetrics=()=>specMetrics(POWER_SPECS,"2024-01-01");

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

export async function loadHousingPageData(): Promise<{ metrics:MetricDatum[]; score:CalculatedScore|null }> {
  const metrics=housingMetrics.map((item)=>({...item}));const {histories}=await getFredHistoriesCached(["MORTGAGE30US","HOUST","PERMIT"],"2024-01-01");
  const mortgage=latest(histories,"MORTGAGE30US");const mortgage3m=absAt(histories,"MORTGAGE30US",13);if(mortgage)updateMetric(metrics,"mortgage30",{value:formatLevelPercent(mortgage.value),change:`${formatBp(mortgage3m)} 3M`,trend:(mortgage3m??0)<0?"Improving":"Tight",...trendFromChange(mortgage3m,false),...source(mortgage)});
  for(const [id,symbol] of [["starts","HOUST"],["permits","PERMIT"]]){const obs=latest(histories,symbol);const change=pctAt(histories,symbol,3);if(obs)updateMetric(metrics,id,{value:`${formatNumber(obs.value/1000,2)}M`,change:`${formatPercent(change)} 3M`,trend:(change??0)>0?"Improving":"Softening",...trendFromChange(change,true),...source(obs)});}
  return {metrics,score:calculateLiveScores(histories).housing??null};
}

export async function loadLiquidityPageData(): Promise<{ metrics:MetricDatum[]; score:CalculatedScore|null }> {
  const metrics=liquidityMetrics.map((item)=>({...item}));const {histories}=await getFredHistoriesCached(["M2SL","WALCL","WTREGEN","RRPONTSYD","EFFR"],"2024-01-01");
  const m2=latest(histories,"M2SL");const m2Yoy=yoyAt(histories.get("M2SL"));const m2Roc=pctAt(histories,"M2SL",3);if(m2){updateMetric(metrics,"m2",{value:`$${formatNumber(m2.value/1000,2)}T`,change:`${formatPercent(m2Yoy)} YoY`,trend:interpretLiquidity(m2Yoy,m2Roc),...trendFromChange(m2Yoy,true),...source(m2)});updateMetric(metrics,"m2-momentum",{value:formatPercent(m2Roc),change:"3M rate of change",trend:(m2Roc??0)>0?"Accelerating":"Contracting",...trendFromChange(m2Roc,true),...source(m2)});}
  const walcl=latest(histories,"WALCL");const walcl3m=pctAt(histories,"WALCL",13);if(walcl)updateMetric(metrics,"walcl",{value:`$${formatNumber(walcl.value/1_000_000,2)}T`,change:`${formatPercent(walcl3m)} 3M`,trend:(walcl3m??0)>0?"Expanding":"Contracting",...trendFromChange(walcl3m,true),...source(walcl)});
  const tga=latest(histories,"WTREGEN");const tga1m=absAt(histories,"WTREGEN",4);if(tga)updateMetric(metrics,"tga",{value:`$${Math.round(tga.value/1000)}B`,change:`${tga1m!==null&&tga1m>=0?"+":""}$${Math.round((tga1m??0)/1000)}B 1M`,trend:(tga1m??0)>0?"Draining liquidity":"Adding liquidity",...trendFromChange(tga1m,false),...source(tga)});
  const rrp=latest(histories,"RRPONTSYD");const rrp1m=absAt(histories,"RRPONTSYD",21);if(rrp)updateMetric(metrics,"rrp",{value:`$${formatNumber(rrp.value,0)}B`,change:`${rrp1m!==null&&rrp1m>=0?"+":""}$${formatNumber(rrp1m??0,0)}B 1M`,trend:(rrp1m??0)<0?"Easing":"Draining",...trendFromChange(rrp1m,false),...source(rrp)});
  const effr=latest(histories,"EFFR");if(effr)updateMetric(metrics,"effr",{value:formatLevelPercent(effr.value),change:`${formatBp(absAt(histories,"EFFR",21))} 1M`,trend:"Observed",direction:"flat",tone:"neutral",...source(effr)});
  return {metrics,score:calculateLiveScores(histories).liquidity??null};
}

export async function loadInternationalLiquidityData():Promise<MetricDatum[]> {
  const {histories}=await getFredHistoriesCached(INTERNATIONAL_LIQUIDITY_SYMBOLS,"2025-01-01");
  return calculateInternationalLiquidityMetrics(histories);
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
