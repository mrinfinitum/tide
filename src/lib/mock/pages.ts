import type { MetricDatum } from "@/lib/types/domain";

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
