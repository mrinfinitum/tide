import "server-only";
import {z} from "zod";
import type {NasdaqLeader} from "../../types/ai-capital";
import {calculateNasdaqReturns,interpretNasdaqMomentum} from "../../markets/nasdaq-calculations";
import type {TickerChartPoint,TickerChartRange,TickerChartSeries} from "../../types/markets";
import {calculateTickerChange,NASDAQ_AI_SYMBOLS,selectTrailingMinutes} from "../../markets/ticker-chart";

const marketDataSchema=z.object({lastSalePrice:z.string(),percentageChange:z.string(),lastTradeTimestamp:z.string(),isRealTime:z.boolean().optional()}).passthrough();
const infoSchema=z.object({data:z.object({symbol:z.string(),companyName:z.string(),isNasdaqListed:z.boolean(),isNasdaq100:z.boolean().optional(),primaryData:marketDataSchema.nullable(),secondaryData:marketDataSchema.nullable().optional(),marketStatus:z.string().nullable().optional(),keyStats:z.object({fiftyTwoWeekHighLow:z.object({value:z.string()}).optional()}).optional()}).nullable()}).passthrough();
const summarySchema=z.object({data:z.object({summaryData:z.object({MarketCap:z.object({value:z.union([z.string(),z.number()])}).optional()}).passthrough()}).nullable()}).passthrough();
const historicalSchema=z.object({data:z.object({tradesTable:z.object({rows:z.array(z.object({date:z.string(),close:z.string()}).passthrough())})}).nullable()}).passthrough();
const intradayChartSchema=z.object({data:z.object({symbol:z.string(),company:z.string(),timeAsOf:z.string(),chart:z.array(z.object({x:z.number(),y:z.number()}))}).nullable()}).passthrough();

interface CompanyDefinition {symbol:string;role:string;}
const companies:readonly CompanyDefinition[]=[
  {symbol:"NVDA",role:"AI accelerators & systems"},
  {symbol:"MSFT",role:"Cloud, models & infrastructure"},
  {symbol:"AAPL",role:"Devices & edge AI"},
  {symbol:"AMZN",role:"Cloud compute & custom silicon"},
  {symbol:"GOOGL",role:"Models, cloud & custom silicon"},
  {symbol:"META",role:"Platforms, models & infrastructure"},
  {symbol:"AVGO",role:"Networking & custom accelerators"},
  {symbol:"TSLA",role:"Autonomy, robotics & compute"},
] as const;
const companyNames:Record<(typeof NASDAQ_AI_SYMBOLS)[number],string>={NVDA:"NVIDIA",MSFT:"Microsoft",AAPL:"Apple",AMZN:"Amazon",GOOGL:"Alphabet",META:"Meta Platforms",AVGO:"Broadcom",TSLA:"Tesla"};

const headers={accept:"application/json","user-agent":"TIDE Macro Intelligence research dashboard",origin:"https://www.nasdaq.com",referer:"https://www.nasdaq.com/"};
const parseNumber=(value:string|number|undefined|null)=>{if(typeof value==="number")return Number.isFinite(value)?value:null;if(!value)return null;const parsed=Number(value.replace(/[$,% ,]/g,""));return Number.isFinite(parsed)?parsed:null;};
const isoDate=(date:Date)=>date.toISOString().slice(0,10);

function unavailable(definition:CompanyDefinition,error:string):NasdaqLeader{
  return{symbol:definition.symbol,name:definition.symbol,role:definition.role,price:null,marketCap:null,dayChange:null,oneMonthChange:null,threeMonthChange:null,fiftyTwoWeekRange:null,trend:"Unavailable",direction:"flat",tone:"neutral",insight:"Verified Nasdaq market data is temporarily unavailable.",marketStatus:null,asOf:null,source:"Nasdaq",error};
}

async function getJson(url:string,revalidate:number){
  const response=await fetch(url,{headers,next:{revalidate},signal:AbortSignal.timeout(15_000)});
  if(!response.ok)throw new Error(`Nasdaq request failed (${response.status})`);
  return response.json();
}

async function loadCompany(definition:CompanyDefinition,asOf:Date):Promise<NasdaqLeader>{
  try{
    const base=`https://api.nasdaq.com/api/quote/${definition.symbol}`;
    const from=new Date(asOf);from.setUTCDate(from.getUTCDate()-125);
    const [infoRaw,summaryRaw,historyRaw]=await Promise.all([
      getJson(`${base}/info?assetclass=stocks`,300),
      getJson(`${base}/summary?assetclass=stocks`,300),
      getJson(`${base}/historical?assetclass=stocks&fromdate=${isoDate(from)}&todate=${isoDate(asOf)}&limit=140`,300),
    ]);
    const info=infoSchema.safeParse(infoRaw),summary=summarySchema.safeParse(summaryRaw),history=historicalSchema.safeParse(historyRaw);
    if(!info.success||!summary.success||!history.success||!info.data.data||!summary.data.data||!history.data.data)throw new Error("Nasdaq returned an invalid company response");
    if(!info.data.data.isNasdaqListed)throw new Error("Company is not Nasdaq listed");
    const market=info.data.data.primaryData??info.data.data.secondaryData??null;
    const price=parseNumber(market?.lastSalePrice),dayChange=parseNumber(market?.percentageChange);
    const changes=calculateNasdaqReturns(price,history.data.data.tradesTable.rows,asOf);
    const interpretation=interpretNasdaqMomentum(definition.role,changes.threeMonth);
    return{symbol:definition.symbol,name:info.data.data.companyName.replace(/ Common Stock.*$/,""),role:definition.role,price,marketCap:parseNumber(summary.data.data.summaryData.MarketCap?.value),dayChange,oneMonthChange:changes.oneMonth,threeMonthChange:changes.threeMonth,fiftyTwoWeekRange:info.data.data.keyStats?.fiftyTwoWeekHighLow?.value??null,...interpretation,marketStatus:info.data.data.marketStatus??null,asOf:market?.lastTradeTimestamp??null,source:"Nasdaq"};
  }catch(error){return unavailable(definition,error instanceof Error?error.message:"Unknown Nasdaq error");}
}

export async function loadNasdaqAiLeaders(){
  const asOf=new Date();
  const leaders=await Promise.all(companies.map((company)=>loadCompany(company,asOf)));
  return leaders.sort((a,b)=>b.marketCap===null?-1:a.marketCap===null?1:b.marketCap-a.marketCap);
}

function historicalStartDate(range:TickerChartRange,asOf:Date){
  if(range==="ALL")return"1900-01-01";
  const start=new Date(asOf);
  if(range==="1W")start.setUTCDate(start.getUTCDate()-10);
  else if(range==="1M")start.setUTCDate(start.getUTCDate()-40);
  else if(range==="6M")start.setUTCMonth(start.getUTCMonth()-6);
  else if(range==="1Y")start.setUTCFullYear(start.getUTCFullYear()-1);
  else if(range==="5Y")start.setUTCFullYear(start.getUTCFullYear()-5);
  return isoDate(start);
}

function parseHistoricalDate(value:string){
  const match=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  if(!match)return null;
  const timestamp=Date.UTC(Number(match[3]),Number(match[1])-1,Number(match[2]));
  return Number.isFinite(timestamp)?timestamp:null;
}

export async function loadNasdaqTickerChart(symbol:(typeof NASDAQ_AI_SYMBOLS)[number],range:TickerChartRange):Promise<TickerChartSeries>{
  const base=`https://api.nasdaq.com/api/quote/${symbol}`;
  let points:TickerChartPoint[],company=companyNames[symbol],asOf:string,coverageNote:string;
  if(range==="1H"||range==="3H"||range==="1D"){
    const parsed=intradayChartSchema.safeParse(await getJson(`${base}/chart?assetclass=stocks`,300));
    if(!parsed.success||!parsed.data.data)throw new Error("Nasdaq intraday chart is unavailable");
    const allPoints=parsed.data.data.chart.map((point)=>({timestamp:point.x,value:point.y})).filter((point)=>Number.isFinite(point.timestamp)&&Number.isFinite(point.value)).sort((a,b)=>a.timestamp-b.timestamp);
    points=range==="1H"?selectTrailingMinutes(allPoints,60):range==="3H"?selectTrailingMinutes(allPoints,180):allPoints;
    company=parsed.data.data.company.replace(/ Common Stock.*$/i,"");
    asOf=parsed.data.data.timeAsOf;
    coverageNote="Minute-level Nasdaq observations for the latest available trading session.";
  }else{
    const now=new Date();
    const limit=range==="ALL"?5000:range==="5Y"?1400:range==="1Y"?280:range==="6M"?150:range==="1M"?40:10;
    const parsed=historicalSchema.safeParse(await getJson(`${base}/historical?assetclass=stocks&fromdate=${historicalStartDate(range,now)}&todate=${isoDate(now)}&limit=${limit}`,300));
    if(!parsed.success||!parsed.data.data)throw new Error("Nasdaq historical chart is unavailable");
    points=parsed.data.data.tradesTable.rows.flatMap((row)=>{const timestamp=parseHistoricalDate(row.date),value=parseNumber(row.close);return timestamp===null||value===null?[]:[{timestamp,value}];}).sort((a,b)=>a.timestamp-b.timestamp);
    asOf=points.length?new Date(points.at(-1)!.timestamp).toISOString().slice(0,10):isoDate(now);
    coverageNote=range==="ALL"?"All history returned by Nasdaq's public feed; currently approximately ten years.":"Daily Nasdaq closing prices through the latest available session.";
  }
  const change=calculateTickerChange(points);
  if(!change||points.length<2)throw new Error("Nasdaq returned insufficient chart observations");
  return{symbol,company,range,points,...change,asOf,source:"Nasdaq",coverageNote};
}
