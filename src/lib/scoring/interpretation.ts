export function interpretInflation(yoyChange: number | null, threeMonthAnnualizedChange: number | null) { if (yoyChange === null || threeMonthAnnualizedChange === null) return "UNAVAILABLE" as const; return yoyChange < 0 && threeMonthAnnualizedChange < 0 ? "COOLING" as const : yoyChange > 0 && threeMonthAnnualizedChange > 0 ? "ACCELERATING" as const : "STABLE" as const; }
export function interpretLabor(unemploymentThreeMonthChange: number | null) { if (unemploymentThreeMonthChange === null) return "UNAVAILABLE" as const; return unemploymentThreeMonthChange >= .2 ? "SOFTENING" as const : unemploymentThreeMonthChange <= -.2 ? "STRENGTHENING" as const : "STABLE" as const; }
export function interpretLiquidity(m2Growth: number | null, m2Momentum: number | null) { if (m2Growth === null || m2Momentum === null) return "UNAVAILABLE" as const; return m2Growth > 0 && m2Momentum > 0 ? "EXPANDING" as const : m2Growth < 0 && m2Momentum < 0 ? "CONTRACTING" as const : "STABLE" as const; }
export function interpretCost(valueChange: number | null) { if (valueChange === null) return "UNAVAILABLE" as const; return valueChange < 0 ? "EASING" as const : valueChange > 0 ? "TIGHTENING" as const : "STABLE" as const; }

interface ExplainableContribution { indicator:string; contribution:number; }

export function describeBtcOpportunity(state:string, contributions:readonly ExplainableContribution[]) {
  const rank=(direction:1|-1)=>contributions.filter((item)=>Math.sign(item.contribution)===direction).sort((a,b)=>Math.abs(b.contribution)-Math.abs(a.contribution)).slice(0,2).map((item)=>item.indicator.toLowerCase());
  const positive=rank(1),negative=rank(-1);
  const lead=`Bitcoin conditions are ${state.toLowerCase()}.`;
  if(positive.length&&negative.length)return `${lead} ${positive.join(" and ")} ${positive.length===1?"is":"are"} supportive, while ${negative.join(" and ")} ${negative.length===1?"remains a headwind":"remain headwinds"}.`;
  if(positive.length)return `${lead} ${positive.join(" and ")} ${positive.length===1?"is the strongest supporting input":"are the strongest supporting inputs"}.`;
  if(negative.length)return `${lead} ${negative.join(" and ")} ${negative.length===1?"is the strongest headwind":"are the strongest headwinds"}.`;
  return `${lead} Available inputs are close to their neutral ranges.`;
}
