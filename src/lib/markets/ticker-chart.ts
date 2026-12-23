import type {TickerChartPoint} from "../types/markets";

export const NASDAQ_AI_SYMBOLS=["NVDA","MSFT","AAPL","AMZN","GOOGL","META","AVGO","TSLA"] as const;

export function selectTrailingMinutes(points:readonly TickerChartPoint[],minutes:number):TickerChartPoint[]{
  if(points.length===0||!Number.isFinite(minutes)||minutes<=0)return[];
  const lastTimestamp=points.at(-1)!.timestamp;
  const cutoff=lastTimestamp-minutes*60_000;
  return points.filter((point)=>point.timestamp>=cutoff);
}

export function calculateTickerChange(points:readonly TickerChartPoint[]){
  const first=points[0]?.value,last=points.at(-1)?.value;
  if(first===undefined||last===undefined||!Number.isFinite(first)||!Number.isFinite(last)||first<=0)return null;
  const changePercent=((last-first)/first)*100;
  if(!Number.isFinite(changePercent))return null;
  return{currentPrice:last,changePercent,direction:changePercent>0?"up" as const:changePercent<0?"down" as const:"flat" as const};
}
