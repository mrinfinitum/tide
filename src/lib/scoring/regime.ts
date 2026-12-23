import type {Tone} from "@/lib/types/dashboard";

export type Regime = "Strong Expansion" | "Expansion" | "Goldilocks" | "Inflationary Expansion" | "Neutral" | "Slowdown" | "Recession Risk" | "Liquidity Expansion" | "Liquidity Contraction" | "Risk-On" | "Risk-Off" | "Crisis";
export const REGIME_DEFINITION_VERSION=1;

export interface RegimeInputs {
  liquidity:number|null;
  inflation:number|null;
  labor:number|null;
  housing:number|null;
  risk:number|null;
  financial:number|null;
}

export interface RegimeClassification {regime:Regime;tone:Tone;rule:string;explanation:string;}
const valid=(value:number|null):value is number=>typeof value==="number"&&Number.isFinite(value)&&value>=0&&value<=100;
const labels:Record<keyof RegimeInputs,string>={liquidity:"liquidity",inflation:"inflation progress",labor:"labor",housing:"housing",risk:"risk appetite",financial:"financial conditions"};

function context(input:RegimeInputs){
  const entries=(Object.entries(input) as [keyof RegimeInputs,number|null][]).filter((entry):entry is [keyof RegimeInputs,number]=>valid(entry[1]));
  const supportive=entries.filter(([,value])=>value>55).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([key])=>labels[key]);
  const headwinds=entries.filter(([,value])=>value<45).sort((a,b)=>a[1]-b[1]).slice(0,1).map(([key])=>labels[key]);
  const support=supportive.length?`${supportive.join(" and ")} ${supportive.length===1?"is":"are"} supportive`:"no component is providing a strong tailwind";
  const headwind=headwinds.length?`, while ${headwinds[0]} remains the main headwind`:"";
  const sentence=`${support}${headwind}.`;
  return sentence.charAt(0).toUpperCase()+sentence.slice(1);
}

export function classifyRegime(input:RegimeInputs):RegimeClassification {
  const critical=[input.liquidity,input.inflation,input.labor,input.risk,input.financial];
  if(critical.some((value)=>!valid(value))||(!valid(input.housing)&&critical.filter(valid).length<5))return{regime:"Neutral",tone:"neutral",rule:"insufficient-coverage",explanation:"The verified component scores do not meet the regime coverage requirement."};
  const housing=valid(input.housing)?input.housing:50;
  const values={...input,housing} as Record<keyof RegimeInputs,number>;
  const {liquidity,inflation,labor,risk,financial}=values;
  let result:Omit<RegimeClassification,"explanation">;
  if(risk<20&&labor<25&&liquidity<25)result={regime:"Crisis",tone:"negative",rule:"systemic-stress"};
  else if(labor<35&&housing<35&&risk<40)result={regime:"Recession Risk",tone:"negative",rule:"labor-housing-risk-stress"};
  else if(liquidity<35&&financial<45)result={regime:"Liquidity Contraction",tone:"negative",rule:"liquidity-and-financial-contraction"};
  else if(risk<40)result={regime:"Risk-Off",tone:"negative",rule:"weak-risk-appetite"};
  else if(labor<45&&housing<45)result={regime:"Slowdown",tone:"negative",rule:"labor-and-housing-slowdown"};
  else if(inflation<40&&risk>60&&labor>55)result={regime:"Inflationary Expansion",tone:"negative",rule:"growth-with-inflation-pressure"};
  else if(labor>70&&risk>70&&liquidity>65&&inflation>50&&housing>55)result={regime:"Strong Expansion",tone:"positive",rule:"broad-strong-expansion"};
  else if(inflation>65&&labor>55&&liquidity>55&&risk>60&&financial>50&&housing>=40)result={regime:"Goldilocks",tone:"positive",rule:"balanced-disinflationary-expansion"};
  else if(liquidity>70&&risk>60)result={regime:"Liquidity Expansion",tone:"positive",rule:"liquidity-led-risk-support"};
  else if(risk>65&&financial>=50)result={regime:"Risk-On",tone:"positive",rule:"constructive-risk-and-financial-conditions"};
  else if(labor>60&&risk>55)result={regime:"Expansion",tone:"positive",rule:"labor-and-risk-expansion"};
  else result={regime:"Neutral",tone:"neutral",rule:"mixed-conditions"};
  const lead:Record<Regime,string>={"Strong Expansion":"Conditions are broadly strong across the economy and markets.",Expansion:"Economic and market conditions remain expansionary.",Goldilocks:"Inflation progress and resilient activity are creating a balanced backdrop.","Inflationary Expansion":"Activity remains constructive, but inflation pressure is elevated.",Neutral:"Economic and market conditions are mixed.",Slowdown:"Labor and housing conditions indicate slowing momentum.","Recession Risk":"Weak labor, housing, and risk conditions are raising recession risk.","Liquidity Expansion":"Liquidity is expanding alongside constructive risk appetite.","Liquidity Contraction":"Liquidity and financial conditions are contracting.","Risk-On":"Risk appetite is constructive and financial conditions are not tightening.","Risk-Off":"Risk appetite is defensive.",Crisis:"Multiple core systems are showing severe stress."};
  return{...result,explanation:`${lead[result.regime]} ${context(values)}`};
}
