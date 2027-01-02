import type {Tone} from "../types/dashboard";
import type {CompositeScoreView,MetricDatum} from "../types/domain";
import type {AiCapitalInterpretation} from "../types/ai-capital";
import type {BeginnerBrief} from "./types";

type ScoreTopic="liquidity"|"housing"|"markets"|"bitcoin";

const topicCopy:Record<ScoreTopic,{topic:string;positive:string;negative:string;neutral:string;watch:string[]}>= {
  liquidity:{topic:"Liquidity",positive:"Money and financial conditions are becoming more supportive.",negative:"Money and financial conditions are becoming less supportive.",neutral:"Liquidity is not giving markets a strong push in either direction.",watch:["Real yields and the U.S. dollar","Central-bank balance sheets and broad-money growth"]},
  housing:{topic:"Housing",positive:"Buyer conditions and housing activity are improving at the margin.",negative:"Affordability and financing conditions remain difficult.",neutral:"Housing is balanced between improving supply and persistent affordability pressure.",watch:["Mortgage rates and monthly payments","Inventory, sales, and price reductions"]},
  markets:{topic:"Markets",positive:"Investors are accepting more risk and financial stress is contained.",negative:"Investors are becoming defensive and market stress is increasing.",neutral:"Markets are mixed; confirmation is more important than chasing performance.",watch:["Credit spreads and volatility","Real yields, the dollar, and market breadth"]},
  bitcoin:{topic:"Bitcoin",positive:"Macro and crypto conditions are relatively supportive, but Bitcoin remains highly volatile.",negative:"Bitcoin conditions are unfavorable or risk is elevated.",neutral:"Bitcoin has no strong opportunity signal; patience and position sizing matter.",watch:["Liquidity, real yields, and the dollar","Valuation, stablecoin liquidity, and momentum"]},
};

export function buildScoreBrief(topic:ScoreTopic,score:Pick<CompositeScoreView,"score"|"state"|"tone">):BeginnerBrief{
  const copy=topicCopy[topic];
  const positive=score.tone==="positive",negative=score.tone==="negative";
  return{topic:copy.topic,state:score.state,tone:score.tone,summary:positive?copy.positive:negative?copy.negative:copy.neutral,meaning:`The ${copy.topic.toLowerCase()} score is ${score.score}/100. Treat it as context for pacing and risk—not as a command to buy or sell.`,watch:copy.watch};
}

/** Brief for a score that could not be computed. It states the gap instead of describing a placeholder value. */
export function buildUnavailableScoreBrief(topic:ScoreTopic):BeginnerBrief{
  const copy=topicCopy[topic];
  return{topic:copy.topic,state:"DATA UNAVAILABLE",tone:"neutral",summary:`The live ${copy.topic.toLowerCase()} score could not be computed from verified observations, so TIDE shows no reading rather than an estimate.`,meaning:"Missing data is not a neutral signal. Check the individual indicators below, which keep their own sources and dates.",watch:copy.watch};
}

export function buildEconomyBrief(groups:Record<string,MetricDatum[]>):BeginnerBrief{
  const metrics=Object.values(groups).flat();
  const positive=metrics.filter((metric)=>metric.tone==="positive").length;
  const negative=metrics.filter((metric)=>metric.tone==="negative").length;
  const tone:Tone=positive>negative?"positive":negative>positive?"negative":"neutral";
  const state=tone==="positive"?"SLOW EXPANSION":tone==="negative"?"ECONOMY SOFTENING":"MIXED";
  return{topic:"Economy",state,tone,summary:tone==="positive"?"The economy has more supportive than weakening signals, but the direction of labor and inflation still matters.":tone==="negative"?"More economic indicators are weakening than improving.":"The economy is sending mixed signals, so one headline should not drive an investment decision.",meaning:"A slowing economy can lower rates but also weaken profits and employment. The speed of change matters more than one data release.",watch:["Unemployment and jobless claims","Three-month inflation trend and interest rates"]};
}

export function buildAiBrief(insight:AiCapitalInterpretation):BeginnerBrief{
  return{topic:"AI capital",state:insight.state,tone:"positive",summary:"Large technology companies are turning AI plans into physical spending on compute, data centers, networking, and construction.",meaning:insight.economy,watch:["Construction milestones versus announcements","Whether revenue growth catches up with capital spending","Credit conditions funding long-duration projects"]};
}

export function buildEnergyBrief(insight:AiCapitalInterpretation):BeginnerBrief{
  return{topic:"Energy",state:insight.energyState,tone:insight.energyUnderway>0?"positive":"neutral",summary:"Power availability is becoming a constraint on AI growth and a new source of infrastructure spending.",meaning:insight.energy,watch:["Transformer and grid-connection lead times","Power prices in data-center regions","Projects moving from agreements into construction"]};
}

