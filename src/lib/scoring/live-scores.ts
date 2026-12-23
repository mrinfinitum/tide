import type { StoredFredObservation } from "@/lib/data/repositories/fred-observations";
import { absoluteChange, annualizedPercentageChange, percentageChange } from "./calculations";
import { SCORE_DEFINITIONS } from "./definitions";
import { calculateCompositeScore, type CalculatedScore } from "./engine";
import { describeBtcOpportunity } from "./interpretation";
import {classifyRegime} from "./regime";

export type ScoreKey = keyof typeof SCORE_DEFINITIONS;
type Histories = Map<string, StoredFredObservation[]>;
const first = (histories: Histories, symbol: string, offset = 0) => histories.get(symbol)?.[offset]?.value;
const pct = (histories: Histories, symbol: string, offset: number) => percentageChange(first(histories,symbol),first(histories,symbol,offset));
const abs = (histories: Histories, symbol: string, offset: number) => absoluteChange(first(histories,symbol),first(histories,symbol,offset));
const yoy = (histories: Histories, symbol: string) => percentageChange(first(histories,symbol),first(histories,symbol,12));
const annualized3m = (histories: Histories, symbol: string) => annualizedPercentageChange(first(histories,symbol),first(histories,symbol,3),4);
const timestamp = (histories: Histories, symbols: readonly string[]) => symbols.flatMap((symbol)=>histories.get(symbol)?.[0]?.availableAt?[histories.get(symbol)![0].availableAt]:[]).sort().at(-1) ?? new Date().toISOString();

export function calculateLiveScores(histories: Histories): Partial<Record<ScoreKey, CalculatedScore>> {
  const timestamps:Record<ScoreKey,string>={
    liquidity:timestamp(histories,["M2SL","WALCL","WTREGEN","RRPONTSYD"]),
    inflation:timestamp(histories,["CPIAUCSL","CPILFESL","PCEPILFE"]),
    labor:timestamp(histories,["UNRATE","PAYEMS","ICSA"]),
    housing:timestamp(histories,["MORTGAGE30US","HOUST","PERMIT"]),
    risk:timestamp(histories,["SP500","NASDAQCOM","VIXCLS","BAMLH0A0HYM2","DTWEXBGS","PCOPPUSDM"]),
    financial:timestamp(histories,["DGS2","DGS10","DFII10","DTWEXBGS","VIXCLS","BAMLH0A0HYM2"]),
    "btc-opportunity":timestamp(histories,["M2SL","DFII10","DTWEXBGS","CORE_STABLECOIN_MCAP","BTC_PRICE_USD_CM","BTC_MVRV"]),
    "economic-tide":"",
  };
  const inputs: Record<ScoreKey, Record<string, number | null | undefined>> = {
    liquidity: { m2_yoy:yoy(histories,"M2SL"), m2_3m:pct(histories,"M2SL",3), fed_assets_3m:pct(histories,"WALCL",13), tga_1m_billions:(abs(histories,"WTREGEN",4)??0)/1000, rrp_1m_billions:abs(histories,"RRPONTSYD",21) },
    inflation: { cpi_yoy:yoy(histories,"CPIAUCSL"), core_cpi_yoy:yoy(histories,"CPILFESL"), core_pce_yoy:yoy(histories,"PCEPILFE"), cpi_3m_annualized:annualized3m(histories,"CPIAUCSL"), core_cpi_3m_annualized:annualized3m(histories,"CPILFESL") },
    labor: { unemployment:first(histories,"UNRATE"), unemployment_3m:abs(histories,"UNRATE",3), payroll_growth:abs(histories,"PAYEMS",1), claims_3m_pct:pct(histories,"ICSA",13) },
    housing: { mortgage_rate:first(histories,"MORTGAGE30US"), mortgage_3m:abs(histories,"MORTGAGE30US",13), starts_3m_pct:pct(histories,"HOUST",3), permits_3m_pct:pct(histories,"PERMIT",3), starts_yoy_pct:yoy(histories,"HOUST") },
    risk: { sp500_3m:pct(histories,"SP500",66), nasdaq_3m:pct(histories,"NASDAQCOM",66), vix_level:first(histories,"VIXCLS"), vix_3m:abs(histories,"VIXCLS",66), hy_spread:first(histories,"BAMLH0A0HYM2"), dollar_3m:pct(histories,"DTWEXBGS",66), copper_3m:pct(histories,"PCOPPUSDM",3) },
    financial: { two_year_3m:abs(histories,"DGS2",66), ten_year_3m:abs(histories,"DGS10",66), real_yield_level:first(histories,"DFII10"), real_yield_3m:abs(histories,"DFII10",66), dollar_3m:pct(histories,"DTWEXBGS",66), vix_level:first(histories,"VIXCLS"), hy_spread:first(histories,"BAMLH0A0HYM2") },
    "btc-opportunity": { m2_yoy:yoy(histories,"M2SL"), real_yield_level:first(histories,"DFII10"), real_yield_3m:abs(histories,"DFII10",66), dollar_3m:pct(histories,"DTWEXBGS",66), stablecoin_3m:pct(histories,"CORE_STABLECOIN_MCAP",90), btc_momentum_3m:pct(histories,"BTC_PRICE_USD_CM",90), mvrv:first(histories,"BTC_MVRV") },
    "economic-tide":{},
  };
  const scores:Partial<Record<ScoreKey,CalculatedScore>>={};
  for(const key of (Object.keys(SCORE_DEFINITIONS) as ScoreKey[]).filter((item)=>item!=="economic-tide")){const result=calculateCompositeScore(SCORE_DEFINITIONS[key],inputs[key],timestamps[key]);if(result&&key==="btc-opportunity")result.description=describeBtcOpportunity(result.state,result.contributions);if(result)scores[key]=result;}
  const regimeInputs={liquidity:scores.liquidity?.score??null,inflation:scores.inflation?.score??null,labor:scores.labor?.score??null,housing:scores.housing?.score??null,risk:scores.risk?.score??null,financial:scores.financial?.score??null};
  inputs["economic-tide"]=regimeInputs;
  timestamps["economic-tide"]=[scores.liquidity,scores.inflation,scores.labor,scores.housing,scores.risk,scores.financial].flatMap((score)=>score?.timestamp?[score.timestamp]:[]).sort().at(-1)??new Date().toISOString();
  const economic=calculateCompositeScore(SCORE_DEFINITIONS["economic-tide"],inputs["economic-tide"],timestamps["economic-tide"]);
  if(economic){const classification=classifyRegime(regimeInputs);const definition=SCORE_DEFINITIONS["economic-tide"];economic.state=classification.regime;economic.tone=classification.tone;economic.description=classification.explanation;economic.confidence=Number((definition.factors.reduce((sum,factor)=>sum+factor.weight*(scores[factor.key as keyof typeof scores]?.confidence??0),0)/definition.factors.reduce((sum,factor)=>sum+factor.weight,0)).toFixed(4));scores["economic-tide"]=economic;}
  return scores;
}
