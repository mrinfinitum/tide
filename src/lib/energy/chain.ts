// "Energy is money": the chain from AI spending to the electricity bill, as five links, each shown with the live card
// that measures it. Picks cards only; every value is the card's own, computed in lib/data/dashboard from official
// series. A link whose card has no observation says so rather than showing a number.
import type {MetricDatum} from "@/lib/types/domain";
import {pillarAnchor} from "@/lib/economy/balance";

export interface ChainLink{step:string;title:string;why:string;anchor:string;metric:MetricDatum|null}

const LINKS:readonly {step:string;title:string;why:string;group:string;ids:readonly string[]}[]=[
  {step:"Money",title:"AI builders spend",why:"Capital spending by the largest AI companies pays for data centres, chips and the power contracts behind them.",group:"AI demand",ids:["capex-total"]},
  {step:"Compute",title:"Data centres fill up",why:"Hosting payrolls and chip output show the buildings and hardware that spending becomes.",group:"AI demand",ids:["hosting-jobs","chip-output"]},
  {step:"Power",title:"The grid works harder",why:"Every rack draws electricity. Utilisation shows how much spare capacity is left for new demand.",group:"Grid and build-out",ids:["power-capacity","power-output"]},
  {step:"Build",title:"New supply gets built",why:"Plants, lines and transformers take years and capital. Their spending and prices show how fast supply can follow.",group:"Grid and build-out",ids:["power-construction","power-construction-private"]},
  {step:"Price",title:"Someone pays the bill",why:"When demand outruns supply, prices move. Households and businesses see it on their electricity bills.",group:"Electricity prices",ids:["power-price","power-cpi"]},
];

/** The five links, each with the first of its cards that has a stored observation. */
export function energyChain(pillars:readonly {group:string;metrics:readonly MetricDatum[]}[]):ChainLink[]{
  const byId=new Map(pillars.flatMap((pillar)=>pillar.metrics.map((metric)=>[metric.id,metric] as const)));
  return LINKS.map(({step,title,why,group,ids})=>({step,title,why,anchor:pillarAnchor(group),metric:ids.map((id)=>byId.get(id)).find((metric)=>metric!==undefined)??null}));
}
