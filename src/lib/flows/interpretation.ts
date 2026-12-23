import type {CapitalFlowMeaning,FlowDatum,Timeframe} from "../types/domain";

const join=(items:readonly string[])=>items.length<2?items[0]??"none":items.length===2?`${items[0]} and ${items[1]}`:`${items.slice(0,-1).join(", ")}, and ${items.at(-1)}`;

export function interpretCapitalFlows(flows:readonly FlowDatum[],timeframe:Timeframe):CapitalFlowMeaning {
  const available=flows.filter((flow)=>flow.isLive);
  const inflows=available.filter((flow)=>flow.direction==="up");
  const outflows=available.filter((flow)=>flow.direction==="down");
  const balanced=available.filter((flow)=>flow.direction==="flat");
  const unavailable=flows.filter((flow)=>!flow.isLive).map((flow)=>flow.label);
  const leader=inflows.find((flow)=>flow.leader)??inflows[0];
  const cash=flows.find((flow)=>flow.id==="cash");
  const riskAssets=flows.filter((flow)=>["stocks","crypto"].includes(flow.id));
  const riskSeeking=cash?.direction==="down"&&riskAssets.some((flow)=>flow.direction==="up");
  const defensive=cash?.direction==="up"&&riskAssets.some((flow)=>flow.direction==="down");
  const broadRiskTaking=riskSeeking&&inflows.length>=3;
  const headline=broadRiskTaking?"Investors are taking more risk across several areas.":defensive?"Investors are moving toward safety.":inflows.length===1&&leader?`${leader.label} is leading, but the move is narrow.`:inflows.length>1?`${join(inflows.map((flow)=>flow.label))} show the strongest demand.`:"Money is waiting for a clearer direction.";
  const timeframeText=timeframe==="1D"?"today":timeframe==="7D"?"over the last week":timeframe==="30D"?"over the last month":"over the last three months";
  const summary=`${timeframeText.charAt(0).toUpperCase()+timeframeText.slice(1)}, ${inflows.length?`${join(inflows.map((flow)=>flow.label))} ${inflows.length===1?"is":"are"} moving up`:"no tracked area has a clear inflow"}${outflows.length?`, while ${join(outflows.map((flow)=>flow.label))} ${outflows.length===1?"is":"are"} moving down`:""}. ${balanced.length?`${join(balanced.map((flow)=>flow.label))} ${balanced.length===1?"is":"are"} mostly balanced.`:""}`;
  const economy=broadRiskTaking?"This usually means investors feel more confident about growth and are more willing to fund businesses and other risky assets. It can help the economy, but it does not prove that growth will accelerate.":riskSeeking?"This hints that investors are willing to take some risk, but the move is not broad enough to call the whole economy strong. One market can rise while jobs, housing, or growth remain mixed.":defensive?"A move toward cash while risk assets fall can signal worry about growth. If it lasts, businesses and households may face more cautious financial conditions.":"The signals are mixed, so markets are not sending a strong message about the economy yet. Mixed flows often appear when investors are waiting for clearer inflation, rate, or growth data.";
  const strongest=inflows.map((flow)=>flow.label);
  const notConfirmed=[...balanced,...outflows].map((flow)=>flow.label);
  const investmentLens=strongest.length?`The strongest evidence is currently in ${join(strongest)}. That makes ${strongest.length===1?"it":"them"} the first place to research—not an automatic buy. Check whether the 30-day and 90-day views agree before treating the move as durable.`:"No category has a strong positive signal right now. Waiting, diversifying, or researching why the signals disagree may be more useful than chasing a weak move.";
  return{timeframe,headline,summary,economy,investmentLens,strongest,notConfirmed,unavailable};
}
