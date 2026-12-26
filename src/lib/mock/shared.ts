import type { MetricDatum, SnapshotRow } from "@/lib/types/domain";

export const snapshot: SnapshotRow[] = [
  ["Fed Funds Rate", "4.25%", "0 bp", "−25 bp", "−100 bp", "Easing", "positive"],
  ["10Y Treasury", "3.82%", "−9 bp", "−21 bp", "−34 bp", "Falling", "positive"],
  ["10Y Real Yield", "1.72%", "−12 bp", "−18 bp", "−25 bp", "Easing", "positive"],
  ["DXY", "97.4", "−0.8%", "−2.3%", "−4.1%", "Weakening", "positive"],
  ["CPI", "2.8%", "−0.1 pp", "−0.3 pp", "−0.6 pp", "Cooling", "positive"],
  ["Core CPI", "3.0%", "0.0 pp", "−0.2 pp", "−0.5 pp", "Cooling", "positive"],
  ["Core PCE", "2.7%", "−0.1 pp", "−0.2 pp", "−0.4 pp", "Cooling", "positive"],
  ["Unemployment", "4.4%", "+0.1 pp", "+0.2 pp", "+0.4 pp", "Softening", "negative"],
  ["Initial Claims", "236K", "+4K", "+11K", "+18K", "Rising", "negative"],
  ["Payroll Growth", "142K", "−18K", "−44K", "−76K", "Slowing", "negative"],
  ["30Y Mortgage", "6.20%", "−8 bp", "−31 bp", "−42 bp", "Improving", "positive"],
  ["Home Prices", "+2.6%", "—", "+0.4%", "+2.6%", "Sticky", "neutral"],
  ["Housing Inventory", "1.38M", "+1.9%", "+8.4%", "+14.2%", "Rising", "positive"],
  ["Housing Starts", "1.34M", "+2.1%", "−1.8%", "+0.6%", "Stable", "neutral"],
  ["Bitcoin", "$117,420", "+3.2%", "+11.8%", "+41.2%", "Improving", "positive"],
  ["S&P 500", "6,280", "+1.1%", "+5.7%", "+13.1%", "Improving", "positive"],
  ["Gold", "$3,480", "+1.6%", "+7.9%", "+22.8%", "Strong", "positive"],
].map(([indicator, current, shortChange, threeMonth, twelveMonth, trend, impact]) => ({ indicator, current, shortChange, threeMonth, twelveMonth, trend, impact: impact as SnapshotRow["impact"] }));

export const economyGroups: Record<string, MetricDatum[]> = {
  Inflation: [
    { id:"cpi", label:"Headline CPI", value:"2.8%", change:"−0.1 pp 1M", trend:"Decelerating", direction:"down", tone:"positive", context:"3M ago 3.1% · 6M ago 3.4%" },
    { id:"core-cpi", label:"Core CPI", value:"3.0%", change:"0.0 pp 1M", trend:"Cooling", direction:"down", tone:"positive", context:"Shelter remains the largest contributor" },
    { id:"pce", label:"Headline PCE", value:"2.5%", change:"−0.1 pp 1M", trend:"Decelerating", direction:"down", tone:"positive" },
    { id:"core-pce", label:"Core PCE", value:"2.7%", change:"−0.1 pp 1M", trend:"Decelerating", direction:"down", tone:"positive" },
    { id:"breakeven", label:"5Y Breakeven", value:"2.24%", change:"−7 bp 1M", trend:"Stable", direction:"flat", tone:"neutral" },
  ],
  Labor: [
    { id:"unrate", label:"Unemployment", value:"4.4%", change:"+0.2 pp 3M", trend:"Softening", direction:"up", tone:"negative", context:"+0.1 pp 1M · +0.4 pp 12M" },
    { id:"payrolls", label:"Nonfarm Payrolls", value:"142K", change:"−18K 1M", trend:"Slowing", direction:"down", tone:"negative" },
    { id:"claims", label:"Initial Claims", value:"236K", change:"+11K 3M", trend:"Rising", direction:"up", tone:"negative" },
    { id:"jolts", label:"Job Openings", value:"7.4M", change:"−2.1% 3M", trend:"Normalizing", direction:"down", tone:"neutral" },
  ],
  Growth: [
    { id:"gdp", label:"Real GDP", value:"2.1%", change:"−0.3 pp QoQ", trend:"Expanding", direction:"up", tone:"positive" },
    { id:"philly", label:"Philadelphia Fed factory activity", value:"49.6", change:"+0.8 1M", trend:"Stabilizing", direction:"up", tone:"neutral" },
    { id:"industrial", label:"Industrial Production", value:"+1.2%", change:"+0.2 pp 3M", trend:"Improving", direction:"up", tone:"positive" },
  ],
  Rates: [
    { id:"effr", label:"Fed Funds", value:"4.25%", change:"−25 bp 3M", trend:"Easing", direction:"down", tone:"positive" },
    { id:"dgs2", label:"2Y Treasury", value:"3.61%", change:"−18 bp 1M", trend:"Falling", direction:"down", tone:"positive" },
    { id:"dgs10", label:"10Y Treasury", value:"3.82%", change:"−9 bp 1M", trend:"Falling", direction:"down", tone:"positive" },
    { id:"curve", label:"2s10s Curve", value:"+21 bp", change:"+9 bp 1M", trend:"Steepening", direction:"up", tone:"neutral" },
  ],
  Consumer: [
    { id:"spending", label:"Real Spending", value:"+2.3%", change:"+0.1 pp 3M", trend:"Resilient", direction:"up", tone:"positive" },
    { id:"sentiment", label:"Consumer Sentiment", value:"67.8", change:"+2.6 1M", trend:"Improving", direction:"up", tone:"positive" },
    { id:"delinquency", label:"Delinquency Rate", value:"3.2%", change:"+0.2 pp 12M", trend:"Rising", direction:"up", tone:"negative" },
  ],
};
