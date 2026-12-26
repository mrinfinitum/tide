// Which series "What changed this week" considers, and how each move is written. See movers.ts for the method.
import type {MoverSpec} from "./movers";

const pct2=(v:number)=>`${v.toFixed(2)}%`;
const pct1=(v:number)=>`${v.toFixed(1)}%`;
const millions=(v:number)=>`${(v/1000).toFixed(2)}M`;

/** Series read as they are stored. */
export const MOVER_SPECS:(MoverSpec&{symbol:string})[]=[
  {symbol:"DGS10",id:"dgs10",label:"10-year Treasury yield",frequency:"daily",unit:"bp",format:pct2,source:"FRED DGS10"},
  {symbol:"DGS2",id:"dgs2",label:"2-year Treasury yield",frequency:"daily",unit:"bp",format:pct2,source:"FRED DGS2"},
  {symbol:"EFFR",id:"effr",label:"fed funds rate",frequency:"daily",unit:"bp",format:pct2,source:"FRED EFFR"},
  {symbol:"T5YIE",id:"breakeven",label:"5-year breakeven inflation",frequency:"daily",unit:"bp",format:pct2,source:"FRED T5YIE"},
  {symbol:"MORTGAGE30US",id:"mortgage30",label:"30-year mortgage rate",frequency:"weekly",unit:"bp",format:pct2,source:"FRED MORTGAGE30US"},
  {symbol:"ICSA",id:"claims",label:"initial jobless claims",frequency:"weekly",unit:"pct",format:(v)=>`${Math.round(v/1000)}K`,source:"FRED ICSA"},
  {symbol:"UNRATE",id:"unrate",label:"unemployment rate",frequency:"monthly",unit:"pp",format:pct1,source:"FRED UNRATE"},
  {symbol:"JTSJOL",id:"jolts",label:"job openings",frequency:"monthly",unit:"pct",format:millions,source:"FRED JTSJOL"},
  {symbol:"UMCSENT",id:"sentiment",label:"consumer sentiment",frequency:"monthly",unit:"pct",format:(v)=>v.toFixed(1),source:"FRED UMCSENT"},
  {symbol:"HOUST",id:"starts",label:"housing starts",frequency:"monthly",unit:"pct",format:millions,source:"FRED HOUST"},
  {symbol:"PERMIT",id:"permits",label:"building permits",frequency:"monthly",unit:"pct",format:millions,source:"FRED PERMIT"},
];

/** Index series whose year-over-year rate is the reading (e.g. CPI → inflation). */
export const MOVER_YOY_SPECS:(MoverSpec&{symbol:string})[]=[
  {symbol:"CPIAUCSL",id:"cpi",label:"headline inflation (CPI)",frequency:"monthly",unit:"pp",format:pct1,source:"FRED CPIAUCSL"},
  {symbol:"CPILFESL",id:"core-cpi",label:"core inflation (CPI)",frequency:"monthly",unit:"pp",format:pct1,source:"FRED CPILFESL"},
  {symbol:"PCEPILFE",id:"core-pce",label:"core PCE inflation",frequency:"monthly",unit:"pp",format:pct1,source:"FRED PCEPILFE"},
  {symbol:"M2SL",id:"m2",label:"M2 money supply growth",frequency:"monthly",unit:"pp",format:pct1,source:"FRED M2SL"},
];
