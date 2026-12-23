import "server-only";
import type { Json } from "@/lib/database.types";
import { getFredHistories } from "@/lib/data/repositories/fred-observations";
import {hasSignalContributions,insertSignalContributions,upsertCompositeScore,upsertRegime,upsertSignalDefinition} from "@/lib/data/repositories/scores";
import { SCORE_DEFINITIONS } from "./definitions";
import { calculateLiveScores, type ScoreKey } from "./live-scores";
import {classifyRegime,REGIME_DEFINITION_VERSION} from "./regime";

const scoreSymbols=["M2SL","WALCL","WTREGEN","RRPONTSYD","CPIAUCSL","CPILFESL","PCEPILFE","UNRATE","PAYEMS","ICSA","MORTGAGE30US","HOUST","PERMIT","SP500","NASDAQCOM","DTWEXBGS","BAMLH0A0HYM2","PCOPPUSDM","VIXCLS","DGS2","DGS10","DFII10","CORE_STABLECOIN_MCAP","BTC_PRICE_USD_CM","BTC_MVRV"] as const;

export async function calculateAndPersistLatestScores() {
  const {histories,error}=await getFredHistories(scoreSymbols,"2024-01-01");
  if(error) throw new Error(error);
  const scores=calculateLiveScores(histories);
  const persisted:{key:string;score:number;state:string;confidence:number;version:number}[]=[];
  for(const key of Object.keys(scores) as ScoreKey[]){
    const score=scores[key];if(!score)continue;
    const definition=SCORE_DEFINITIONS[key];
    const definitionId=await upsertSignalDefinition({key:definition.key,name:definition.label,scoreType:definition.key,version:definition.version,calculationConfig:definition as unknown as Json});
    const scoreDate=score.timestamp.slice(0,10);
    await upsertCompositeScore({scoreType:definition.key,scoreDate,availableAt:score.timestamp,score:score.score,state:score.state,confidence:score.confidence,definitionVersion:score.version,explanation:score.description});
    const existing=await hasSignalContributions(definitionId,score.timestamp,score.version);
    if(!existing)await insertSignalContributions(score.contributions.map((item)=>({signalDefinitionId:definitionId,calculatedAt:score.timestamp,rawValue:item.rawValue,normalizedValue:item.normalizedValue,weight:item.weight,direction:item.direction==="up"?1:item.direction==="down"?-1:0,contribution:item.contribution,explanation:item.explanation,inputs:{score_key:key,score_date:scoreDate,definition_version:score.version,indicator:item.indicator} as Json})));
    persisted.push({key,score:score.score,state:score.state,confidence:score.confidence,version:score.version});
  }
  const economic=scores["economic-tide"];
  if(economic){
    const regimeInputs={liquidity:scores.liquidity?.score??null,inflation:scores.inflation?.score??null,labor:scores.labor?.score??null,housing:scores.housing?.score??null,risk:scores.risk?.score??null,financial:scores.financial?.score??null};
    const classification=classifyRegime(regimeInputs);
    const components=Object.fromEntries(Object.entries(regimeInputs).map(([key,value])=>[key,{score:value,confidence:scores[key as ScoreKey]?.confidence??null,score_version:scores[key as ScoreKey]?.version??null,timestamp:scores[key as ScoreKey]?.timestamp??null}]));
    await upsertRegime({regimeDate:economic.timestamp.slice(0,10),availableAt:economic.timestamp,regime:classification.regime,confidence:economic.confidence,inputs:{economic_tide_score:economic.score,economic_tide_version:economic.version,classification_rule:classification.rule,components} as Json,definitionVersion:REGIME_DEFINITION_VERSION,explanation:classification.explanation});
  }
  return persisted;
}
