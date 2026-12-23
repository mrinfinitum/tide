import type {TodayDashboard,Tone} from "../types/dashboard";
import type {CapitalFlowMeaning,CompositeScoreView,MetricDatum} from "../types/domain";
import type {AiCapitalInterpretation} from "../types/ai-capital";
import type {BeginnerBrief,InvestmentPlaybook} from "./types";

type ScoreTopic="liquidity"|"housing"|"markets"|"bitcoin";

const topicCopy:Record<ScoreTopic,{topic:string;positive:string;negative:string;neutral:string;positiveFavor:string[];negativeFavor:string[];watch:string[]}>= {
  liquidity:{topic:"Liquidity",positive:"Money and financial conditions are becoming more supportive.",negative:"Money and financial conditions are becoming less supportive.",neutral:"Liquidity is not giving markets a strong push in either direction.",positiveFavor:["Risk assets with improving fundamentals","Credit-sensitive assets when spreads remain calm"],negativeFavor:["Liquidity and shorter-duration assets","Smaller position sizes and stronger balance sheets"],watch:["Real yields and the U.S. dollar","Central-bank balance sheets and broad-money growth"]},
  housing:{topic:"Housing",positive:"Buyer conditions and housing activity are improving at the margin.",negative:"Affordability and financing conditions remain difficult.",neutral:"Housing is balanced between improving supply and persistent affordability pressure.",positiveFavor:["Patient buyers with a long time horizon","Housing-related assets after activity confirms"],negativeFavor:["Cash flexibility while affordability is poor","Waiting for rates, supply, or prices to improve"],watch:["Mortgage rates and monthly payments","Inventory, sales, and price reductions"]},
  markets:{topic:"Markets",positive:"Investors are accepting more risk and financial stress is contained.",negative:"Investors are becoming defensive and market stress is increasing.",neutral:"Markets are mixed; confirmation is more important than chasing performance.",positiveFavor:["Diversified equities with broad participation","Gradual risk exposure rather than concentrated bets"],negativeFavor:["Quality, diversification, and liquidity","Avoiding leverage and crowded speculative trades"],watch:["Credit spreads and volatility","Real yields, the dollar, and market breadth"]},
  bitcoin:{topic:"Bitcoin",positive:"Macro and crypto conditions are relatively supportive, but Bitcoin remains highly volatile.",negative:"Bitcoin conditions are unfavorable or risk is elevated.",neutral:"Bitcoin has no strong opportunity signal; patience and position sizing matter.",positiveFavor:["Small, planned exposure for investors who accept large drawdowns","Gradual entries instead of chasing a single price"],negativeFavor:["Preserving capital and waiting for confirmation","Avoiding leverage"],watch:["Liquidity, real yields, and the dollar","Valuation, stablecoin liquidity, and momentum"]},
};

export function buildScoreBrief(topic:ScoreTopic,score:Pick<CompositeScoreView,"score"|"state"|"tone">):BeginnerBrief{
  const copy=topicCopy[topic];
  const positive=score.tone==="positive",negative=score.tone==="negative";
  return{topic:copy.topic,state:score.state,tone:score.tone,summary:positive?copy.positive:negative?copy.negative:copy.neutral,meaning:`The ${copy.topic.toLowerCase()} score is ${score.score}/100. Treat it as context for pacing and risk—not as a command to buy or sell.`,mayFavor:positive?copy.positiveFavor:negative?copy.negativeFavor:["Regular diversified investing","Waiting for clearer confirmation before tactical changes"],watch:copy.watch};
}

/** Brief for a score that could not be computed. It states the gap instead of describing a placeholder value. */
export function buildUnavailableScoreBrief(topic:ScoreTopic):BeginnerBrief{
  const copy=topicCopy[topic];
  return{topic:copy.topic,state:"DATA UNAVAILABLE",tone:"neutral",summary:`The live ${copy.topic.toLowerCase()} score could not be computed from verified observations, so TIDE shows no reading rather than an estimate.`,meaning:"Missing data is not a neutral signal. Check the individual indicators below, which keep their own sources and dates.",mayFavor:["Waiting for verified data before acting on this view"],watch:copy.watch};
}

export function buildEconomyBrief(groups:Record<string,MetricDatum[]>):BeginnerBrief{
  const metrics=Object.values(groups).flat();
  const positive=metrics.filter((metric)=>metric.tone==="positive").length;
  const negative=metrics.filter((metric)=>metric.tone==="negative").length;
  const tone:Tone=positive>negative?"positive":negative>positive?"negative":"neutral";
  const state=tone==="positive"?"SLOW EXPANSION":tone==="negative"?"ECONOMY SOFTENING":"MIXED";
  return{topic:"Economy",state,tone,summary:tone==="positive"?"The economy has more supportive than weakening signals, but the direction of labor and inflation still matters.":tone==="negative"?"More economic indicators are weakening than improving.":"The economy is sending mixed signals, so one headline should not drive an investment decision.",meaning:"A slowing economy can lower rates but also weaken profits and employment. The speed of change matters more than one data release.",mayFavor:tone==="negative"?["Higher-quality and more defensive assets","Keeping near-term money out of volatile investments"]:["Diversified long-term exposure","Businesses with durable earnings rather than pure speculation"],watch:["Unemployment and jobless claims","Three-month inflation trend and interest rates"]};
}

export function buildFlowBrief(meaning:CapitalFlowMeaning):BeginnerBrief{
  return{topic:"Money flows",state:meaning.headline,tone:"neutral",summary:meaning.summary,meaning:meaning.investmentLens,mayFavor:meaning.strongest.length?meaning.strongest.map((item)=>`${item} has the strongest current proxy support`):["No asset class has confirmed leadership"],watch:[...meaning.notConfirmed.slice(0,2),...meaning.unavailable.slice(0,1)].slice(0,3)};
}

export function buildAiBrief(insight:AiCapitalInterpretation):BeginnerBrief{
  return{topic:"AI capital",state:insight.state,tone:"positive",summary:"Large technology companies are turning AI plans into physical spending on compute, data centers, networking, and construction.",meaning:insight.economy,mayFavor:["Semiconductors, networking, and infrastructure businesses with real demand","Companies converting heavy spending into durable revenue"],watch:["Construction milestones versus announcements","Whether revenue growth catches up with capital spending","Credit conditions funding long-duration projects"]};
}

export function buildEnergyBrief(insight:AiCapitalInterpretation):BeginnerBrief{
  return{topic:"Energy",state:insight.energyState,tone:insight.energyUnderway>0?"positive":"neutral",summary:"Power availability is becoming a constraint on AI growth and a new source of infrastructure spending.",meaning:insight.energy,mayFavor:["Grid equipment, generation, and construction with confirmed contracts","Regions able to add reliable power without large cost shocks"],watch:["Transformer and grid-connection lead times","Power prices in data-center regions","Projects moving from agreements into construction"]};
}

export const researchBrief:BeginnerBrief={topic:"Research",state:"EVIDENCE FIRST",tone:"neutral",summary:"This page exists to test whether popular macro relationships actually held up in point-in-time data.",meaning:"A correlation is not a guarantee, and a relationship can disappear when the market regime changes.",mayFavor:["Testing an idea before acting on it","Comparing multiple periods instead of one successful example"],watch:["Look-ahead bias and revised data","Small samples and unstable correlations"]};

function tide(dashboard:TodayDashboard,id:string){return dashboard.tides.find((item)=>item.id===id);}
function assetState(score:number|undefined,positive="FAVORABLE",neutral="MIXED",negative="UNFAVORABLE"){
  if(score===undefined)return{state:"DATA LIMITED",tone:"neutral" as const};
  return score>=65?{state:positive,tone:"positive" as const}:score<45?{state:negative,tone:"negative" as const}:{state:neutral,tone:"neutral" as const};
}

export function buildInvestmentPlaybook(dashboard:TodayDashboard,btcScore:CompositeScoreView|null):InvestmentPlaybook{
  const regimeScore=dashboard.regime.score??50;
  const regimeTone=dashboard.regime.tone;
  const risk=tide(dashboard,"risk"),inflation=tide(dashboard,"inflation"),housing=tide(dashboard,"housing");
  const equity=assetState(risk?.score),bond=assetState(inflation?.score,"IMPROVING BACKDROP","MIXED","RATE RISK"),property=assetState(housing?.score),bitcoin=assetState(btcScore?.score,"FAVORABLE · HIGH RISK","NEUTRAL · HIGH RISK","RISK ELEVATED");
  const deployment=regimeScore>=65?"GRADUAL DEPLOYMENT":regimeScore<45?"PRESERVE FLEXIBILITY":"STEADY AND SELECTIVE";
  return{state:dashboard.regime.label,tone:regimeTone,summary:regimeTone==="positive"?"The environment is supportive enough to maintain a long-term plan, but not precise enough to justify an all-in market-timing decision.":regimeTone==="negative"?"The environment argues for stronger risk controls, liquidity, and patience—not panic or guaranteed market calls.":"Conditions are mixed. Regular investing and diversification matter more than a tactical forecast.",actions:[
    {label:"Regular long-term plan",state:regimeScore<35?"REVIEW RISK":"CONTINUE CONSISTENTLY",tone:regimeScore<35?"neutral":"positive",explanation:"If your time horizon and emergency reserves support investing, macro noise alone should not constantly overturn the core plan."},
    {label:"New lump-sum cash",state:deployment,tone:regimeScore>=65?"positive":regimeScore<45?"negative":"neutral",explanation:regimeScore>=65?"Consider staged entries rather than relying on one perfect day.":regimeScore<45?"Keep flexibility while conditions are weak; define the evidence required before adding risk.":"Use smaller scheduled entries while signals remain mixed."},
    {label:"Speculative exposure",state:btcScore?.score!==undefined&&btcScore.score>=75?"CONDITIONS SUPPORTIVE · SIZE CAREFULLY":"STAY SELECTIVE",tone:btcScore?.tone??"neutral",explanation:"High-volatility assets can suffer large losses even when macro conditions look favorable. Avoid leverage and define a maximum loss you can tolerate."},
  ],assets:[
    {asset:"Broad diversified equities",...equity,explanation:risk?`Risk appetite is ${risk.state.toLowerCase()} at ${risk.score}/100. Prefer broad participation over one-company concentration.`:"Risk coverage is unavailable."},
    {asset:"Treasuries and high-quality bonds",...bond,explanation:inflation?`The inflation tide is ${inflation.state.toLowerCase()} at ${inflation.score}/100; yields and duration still determine risk.`:"Inflation coverage is unavailable."},
    {asset:"Bitcoin",...bitcoin,explanation:btcScore?`Opportunity conditions are ${btcScore.state.toLowerCase()} at ${btcScore.score}/100, but drawdown risk remains high.`:"A verified opportunity score is unavailable."},
    {asset:"Housing and real-estate exposure",...property,explanation:housing?`Housing conditions are ${housing.state.toLowerCase()} at ${housing.score}/100; affordability and financing remain central.`:"Housing coverage is unavailable."},
    {asset:"Cash and near-term reserves",state:"PERSONAL PRIORITY",tone:"neutral",explanation:"Money needed soon and emergency reserves should not depend on a favorable market forecast."},
    {asset:"Gold",state:"DATA LIMITED",tone:"neutral",explanation:"TIDE does not yet have sufficient verified gold inputs for an explainable allocation signal."},
  ],watch:["Unemployment rising faster than expected","Liquidity turning from expansion to contraction","Real yields and the dollar rising together","Credit spreads widening while market breadth weakens"]};
}

export function buildTodayBrief(dashboard:TodayDashboard,btcScore:CompositeScoreView|null):BeginnerBrief{
  const playbook=buildInvestmentPlaybook(dashboard,btcScore);
  return{topic:"Your 10-second brief",state:playbook.state,tone:playbook.tone,summary:playbook.summary,meaning:playbook.actions[1].explanation,mayFavor:playbook.assets.filter((asset)=>asset.tone==="positive").map((asset)=>asset.asset).slice(0,3).length?playbook.assets.filter((asset)=>asset.tone==="positive").map((asset)=>asset.asset).slice(0,3):["A diversified regular plan"],watch:playbook.watch.slice(0,3)};
}
