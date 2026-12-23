export interface BtcSpotQuote {
  symbol: "BTC-USD";
  price: number;
  bid: number | null;
  ask: number | null;
  volume24h: number | null;
  marketTime: string;
  fetchedAt: string;
  source: "Coinbase Exchange";
}

export type TickerChartRange="1H"|"3H"|"1D"|"1W"|"1M"|"6M"|"1Y"|"5Y"|"ALL";

export interface TickerChartPoint {
  timestamp:number;
  value:number;
}

export interface TickerChartSeries {
  symbol:string;
  company:string;
  range:TickerChartRange;
  points:TickerChartPoint[];
  currentPrice:number;
  changePercent:number;
  direction:"up"|"down"|"flat";
  asOf:string;
  source:"Nasdaq";
  coverageNote:string;
}
