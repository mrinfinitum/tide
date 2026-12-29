// How a market series' latest three-month move reads, as one of four levels, for colour on the Markets page.
// Pure: no I/O. The level only restates two things already shown beside it, so it stays explainable:
//   - which way the move cuts (the same favourable direction the page's trend tone uses), and
//   - how big it is next to the series' own three-month moves over the stored history.
// quiet: smaller than the median of those moves. sharp: an unfavourable move at or above their 80th percentile.
import {absoluteChange,percentageChange} from "@/lib/scoring/calculations";

export type MoveLevel="favourable"|"quiet"|"unfavourable"|"sharp";

export const QUIET_BELOW=0.5;
export const SHARP_FROM=0.8;

export const MOVE_LEVEL_WORDS:Record<MoveLevel,string>={
  favourable:"Favourable move",
  quiet:"Quiet: a smaller move than usual",
  unfavourable:"Unfavourable move",
  sharp:"Sharp unfavourable move",
};

export interface MoveReading{level:MoveLevel;/** Share of the series' stored three-month moves that were smaller than this one, 0 to 1. */rank:number;samples:number}

/** values: newest first, as stored. offset: how many observations back the change is measured (66 trading days, or 3
 *  months for a monthly series). Null when there is no current change or too little history to rank it. */
export function moveLevel(values:readonly number[],offset:number,kind:"percent"|"absolute",upIsGood:boolean,minSamples=20):MoveReading|null{
  const change=(index:number)=>kind==="percent"?percentageChange(values[index],values[index+offset]):absoluteChange(values[index],values[index+offset]);
  const current=change(0);
  if(current===null)return null;
  const moves:number[]=[];
  for(let index=0;index+offset<values.length;index++){const move=change(index);if(move!==null)moves.push(Math.abs(move));}
  if(moves.length<minSamples)return null;
  const size=Math.abs(current);
  const rank=moves.filter((move)=>move<size).length/moves.length;
  if(current===0||rank<QUIET_BELOW)return {level:"quiet",rank,samples:moves.length};
  if((current>0)===upIsGood)return {level:"favourable",rank,samples:moves.length};
  return {level:rank>=SHARP_FROM?"sharp":"unfavourable",rank,samples:moves.length};
}
