import type { MetricDatum } from "@/lib/types/domain";

export const housingMetrics: MetricDatum[] = [
  { id:"mortgage30", label:"30Y Mortgage", value:"6.20%", change:"−31 bp 3M", trend:"Improving", direction:"down", tone:"positive" },
  { id:"mortgage15", label:"15Y Mortgage", value:"5.52%", change:"−27 bp 3M", trend:"Improving", direction:"down", tone:"positive" },
  { id:"price", label:"Median Home Price", value:"$428K", change:"+2.6% YoY", trend:"Sticky", direction:"up", tone:"neutral" },
  { id:"case-shiller", label:"Case–Shiller", value:"+2.9%", change:"−1.2 pp YoY", trend:"Cooling", direction:"down", tone:"positive" },
  { id:"existing", label:"Existing Sales", value:"4.12M", change:"+1.8% 3M", trend:"Stabilizing", direction:"up", tone:"positive" },
  { id:"new", label:"New Home Sales", value:"681K", change:"−2.4% 3M", trend:"Softening", direction:"down", tone:"negative" },
  { id:"starts", label:"Housing Starts", value:"1.34M", change:"−1.8% 3M", trend:"Softening", direction:"down", tone:"negative" },
  { id:"permits", label:"Building Permits", value:"1.41M", change:"+0.9% 3M", trend:"Stable", direction:"flat", tone:"neutral" },
  { id:"inventory", label:"Inventory", value:"1.38M", change:"+14.2% YoY", trend:"Rising", direction:"up", tone:"positive" },
  { id:"supply", label:"Months Supply", value:"4.1", change:"+0.5 YoY", trend:"Buyer-friendly", direction:"up", tone:"positive" },
];

export const liquidityMetrics: MetricDatum[] = [
  { id:"m2", label:"U.S. M2", value:"$21.8T", change:"+3.1% YoY", trend:"Expanding", direction:"up", tone:"positive" },
  { id:"m2-momentum", label:"M2 3M ROC", value:"+1.2%", change:"+0.4 pp", trend:"Accelerating", direction:"up", tone:"positive" },
  { id:"walcl", label:"Fed Balance Sheet", value:"$6.71T", change:"−0.8% 3M", trend:"Contracting", direction:"down", tone:"negative" },
  { id:"reserves", label:"Bank Reserves", value:"$3.36T", change:"+1.4% 3M", trend:"Stable", direction:"flat", tone:"neutral" },
  { id:"tga", label:"Treasury General Account", value:"$782B", change:"+$41B 1M", trend:"Draining liquidity", direction:"up", tone:"negative" },
  { id:"rrp", label:"Reverse Repo", value:"$94B", change:"−$22B 1M", trend:"Easing", direction:"down", tone:"positive" },
  { id:"effr", label:"Effective Fed Funds", value:"4.25%", change:"0 bp 1M", trend:"Stable", direction:"flat", tone:"neutral" },
  { id:"sofr", label:"SOFR", value:"4.28%", change:"+1 bp 1M", trend:"Stable", direction:"flat", tone:"neutral" },
];

export const marketMetrics: MetricDatum[] = [
  { id:"spx", label:"S&P 500", value:"6,280", change:"+5.7% 3M", trend:"Improving", direction:"up", tone:"positive" },
  { id:"ndx", label:"Nasdaq", value:"21,940", change:"+8.9% 3M", trend:"Leading", direction:"up", tone:"positive" },
  { id:"rut", label:"Russell 2000", value:"2,240", change:"+3.1% 3M", trend:"Broadening", direction:"up", tone:"positive" },
  { id:"dxy", label:"U.S. Dollar", value:"97.4", change:"−2.3% 3M", trend:"Weakening", direction:"down", tone:"positive" },
  { id:"vix", label:"VIX", value:"14.8", change:"−3.2 3M", trend:"Calm", direction:"down", tone:"positive" },
  { id:"move", label:"MOVE", value:"82.1", change:"−6.7 3M", trend:"Easing", direction:"down", tone:"positive" },
  { id:"gold", label:"Gold", value:"$3,480", change:"+7.9% 3M", trend:"Strong", direction:"up", tone:"positive" },
  { id:"silver", label:"Silver", value:"$38.20", change:"+11.4% 3M", trend:"Strong", direction:"up", tone:"positive" },
  { id:"oil", label:"WTI Oil", value:"$68.40", change:"−4.7% 3M", trend:"Weak", direction:"down", tone:"neutral" },
  { id:"copper", label:"Copper", value:"$4.62", change:"+4.1% 3M", trend:"Improving", direction:"up", tone:"positive" },
  { id:"hy", label:"HY Credit Spread", value:"286 bp", change:"−24 bp 3M", trend:"Tightening", direction:"down", tone:"positive" },
  { id:"dgs2", label:"2Y Treasury", value:"3.61%", change:"−18 bp 3M", trend:"Easing", direction:"down", tone:"positive" },
  { id:"dgs10", label:"10Y Treasury", value:"3.82%", change:"−21 bp 3M", trend:"Easing", direction:"down", tone:"positive" },
  { id:"real-yield", label:"10Y Real Yield", value:"1.72%", change:"−18 bp 3M", trend:"Easing", direction:"down", tone:"positive" },
];

export const bitcoinMetrics: MetricDatum[] = [
  { id:"btc", label:"BTC Price", value:"$117,420", change:"+11.8% 3M", trend:"Improving", direction:"up", tone:"positive" },
  { id:"etf", label:"ETF Flows", value:"+$428M", change:"7D net", trend:"Strengthening", direction:"up", tone:"positive" },
  { id:"stable", label:"Stablecoin Liquidity", value:"$181B", change:"+4.2% 3M", trend:"Expanding", direction:"up", tone:"positive" },
  { id:"mvrv", label:"MVRV", value:"2.40", change:"+0.18 3M", trend:"Elevated", direction:"up", tone:"negative" },
  { id:"realized", label:"Realized Price", value:"$52,840", change:"+8.1% 3M", trend:"Rising", direction:"up", tone:"positive" },
  { id:"exchange", label:"Exchange Balances", value:"2.42M BTC", change:"−2.1% 3M", trend:"Declining", direction:"down", tone:"positive" },
  { id:"funding", label:"Funding Rate", value:"0.009%", change:"8H", trend:"Balanced", direction:"flat", tone:"neutral" },
  { id:"oi", label:"Open Interest", value:"$43.2B", change:"+9.4% 1M", trend:"Rising", direction:"up", tone:"negative" },
  { id:"ma200", label:"200D Moving Avg", value:"$91,200", change:"+28.8% distance", trend:"Above", direction:"up", tone:"positive" },
  { id:"ath", label:"Distance from ATH", value:"−5.3%", change:"Current cycle", trend:"Near high", direction:"up", tone:"neutral" },
  { id:"hash", label:"Hash Rate", value:"1.04 ZH/s", change:"+12.1% 3M", trend:"Strong", direction:"up", tone:"positive" },
  { id:"momentum", label:"90-Day Momentum", value:"+11.8%", change:"Price return", trend:"Improving", direction:"up", tone:"positive" },
  { id:"supply", label:"Current Supply", value:"20.1M BTC", change:"Current", trend:"Expanding", direction:"up", tone:"neutral" },
  { id:"liquidations", label:"Liquidations", value:"Unavailable", trend:"Provider required", direction:"flat", tone:"neutral" },
  { id:"lth", label:"Long-Term Holder", value:"14.4M BTC", change:"+0.7% 3M", trend:"Accumulating", direction:"up", tone:"positive" },
];
