// Which energy series "What changed this week" on the Energy page considers, and how each move is written.
// The method is the Economy page's (lib/economy/movers.ts): a series qualifies only with a reading in the last week.
import type {MoverSpec} from "@/lib/economy/movers";

const dollars=(digits:number)=>(v:number)=>`$${v.toLocaleString("en-US",{minimumFractionDigits:digits,maximumFractionDigits:digits})}`;
const pct1=(v:number)=>`${v.toFixed(1)}%`;

/** Series read as they are stored. */
export const ENERGY_MOVER_SPECS:(MoverSpec&{symbol:string})[]=[
  {symbol:"DHHNGSP",id:"natural-gas",label:"Henry Hub natural gas",frequency:"daily",unit:"pct",format:dollars(2),source:"FRED DHHNGSP"},
  {symbol:"DCOILWTICO",id:"oil-wti",label:"crude oil (WTI)",frequency:"daily",unit:"pct",format:dollars(2),source:"FRED DCOILWTICO"},
  {symbol:"APU000072610",id:"power-price",label:"the average home electricity price",frequency:"monthly",unit:"pct",format:(v)=>`${(v*100).toFixed(1)}¢/kWh`,source:"FRED APU000072610"},
  {symbol:"PNGASEUUSDM",id:"gas-eu",label:"European natural gas",frequency:"monthly",unit:"pct",format:dollars(2),source:"FRED PNGASEUUSDM"},
  {symbol:"PCOALAUUSDM",id:"coal",label:"coal",frequency:"monthly",unit:"pct",format:dollars(0),source:"FRED PCOALAUUSDM"},
  {symbol:"PURANUSDM",id:"uranium",label:"uranium",frequency:"monthly",unit:"pct",format:dollars(2),source:"FRED PURANUSDM"},
  {symbol:"CAPUTLG2211S",id:"power-capacity",label:"grid capacity in use",frequency:"monthly",unit:"pp",format:pct1,source:"FRED CAPUTLG2211S"},
  {symbol:"TLPWRCONS",id:"power-construction",label:"power construction spending",frequency:"monthly",unit:"pct",format:(v)=>`$${(v/1000).toFixed(0)}B a year`,source:"FRED TLPWRCONS"},
  {symbol:"CES4422000001",id:"utility-jobs",label:"utility jobs",frequency:"monthly",unit:"pct",format:(v)=>`${Math.round(v).toLocaleString("en-US")}K`,source:"FRED CES4422000001"},
  {symbol:"PCOPPUSDM",id:"copper",label:"copper",frequency:"monthly",unit:"pct",format:dollars(0),source:"FRED PCOPPUSDM"},
  {symbol:"PALUMUSDM",id:"aluminium",label:"aluminium",frequency:"monthly",unit:"pct",format:dollars(0),source:"FRED PALUMUSDM"},
];

/** Price indexes whose year-over-year rate is the reading. */
export const ENERGY_MOVER_YOY_SPECS:(MoverSpec&{symbol:string})[]=[
  {symbol:"CUSR0000SEHF01",id:"power-cpi",label:"household electricity inflation",frequency:"monthly",unit:"pp",format:pct1,source:"FRED CUSR0000SEHF01"},
  {symbol:"WPU0543",id:"power-industrial",label:"industrial electricity price inflation",frequency:"monthly",unit:"pp",format:pct1,source:"FRED WPU0543"},
  {symbol:"PCU335311335311",id:"transformers",label:"transformer price inflation",frequency:"monthly",unit:"pp",format:pct1,source:"FRED PCU335311335311"},
];
