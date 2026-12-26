// "What changed this week" on the Economy page. Pure and reproducible from the stored observations given:
//  1. A series qualifies when its newest observation became available in the last seven days.
//  2. Its move is the change over its window (a month for daily, weekly and monthly series, a quarter for
//     quarterly ones): in basis points or percentage points for rates, in percent for levels.
//  3. Its typical move is the average size of the same-length move over the year before, in non-overlapping steps.
//  4. Series are ranked by move ÷ typical move, largest first; at least four earlier moves are needed to rank.
// Histories are newest first, as the repository returns them.

import {absoluteChange,percentageChange} from "@/lib/scoring/calculations";
import {periodsBefore,yearOverYear,type SeriesFrequency,type SeriesPoint} from "@/lib/data/dashboard/series-metrics";

export interface MoverPoint extends SeriesPoint{availableAt?:string}

export interface MoverSpec{
  id:string;
  /** Lower-case phrase that starts the sentence, e.g. "10-year Treasury yield". */
  label:string;
  frequency:SeriesFrequency;
  /** "bp" or "pp": the series is a rate and its move is a difference; "pct": the move is a percent change. */
  unit:"bp"|"pp"|"pct";
  /** Formats the newest value, e.g. 4.52 → "4.52%". */
  format:(value:number)=>string;
  source:string;
}

export interface Mover{id:string;sentence:string;move:number;ratio:number;observedAt:string;source:string}

const DAY=86_400_000;
export const MOVER_WINDOW_DAYS=7;
export const MIN_PRIOR_MOVES=4;

/** Periods in one move window: about a month (a quarter for quarterly series). */
export const windowPeriods=(frequency:SeriesFrequency)=>frequency==="daily"?21:frequency==="weekly"?4:1;
const windowWords=(frequency:SeriesFrequency)=>frequency==="quarterly"?"in a quarter":"in a month";

function moveBetween(unit:MoverSpec["unit"],current:number|undefined,previous:number|undefined):number|null{
  return unit==="pct"?percentageChange(current,previous):absoluteChange(current,previous);
}

/** The move over one window ending at `index` (0 = newest), or null if the earlier observation is missing. */
function moveAt(history:readonly SeriesPoint[],index:number,spec:MoverSpec):number|null{
  const rest=history.slice(index);
  return moveBetween(spec.unit,rest[0]?.value,periodsBefore(rest,windowPeriods(spec.frequency),spec.frequency)?.value);
}

function formatMove(unit:MoverSpec["unit"],move:number){
  const sign=move>0?"+":move<0?"−":"±";
  const size=Math.abs(move);
  if(unit==="bp")return `${sign}${Math.round(size*100)} bp`;
  if(unit==="pp")return `${sign}${size.toFixed(1)} pp`;
  return `${sign}${size.toFixed(1)}%`;
}

/** One series' move and how unusual it is, or null if it does not qualify (no new reading, or too little history). */
export function moverFor(spec:MoverSpec,history:readonly MoverPoint[]|undefined,now:Date):Mover|null{
  const newest=history?.[0];
  if(!history||!newest)return null;
  const arrived=Date.parse(newest.availableAt??`${newest.observationDate}T00:00:00Z`);
  if(!Number.isFinite(arrived)||now.getTime()-arrived>MOVER_WINDOW_DAYS*DAY||arrived>now.getTime())return null;
  const move=moveAt(history,0,spec);
  if(move===null)return null;
  const step=windowPeriods(spec.frequency);
  const yearPeriods=spec.frequency==="daily"?252:spec.frequency==="weekly"?52:spec.frequency==="monthly"?12:4;
  const prior:number[]=[];
  for(let k=1;k<=Math.floor(yearPeriods/step);k++){
    // Monthly and quarterly series step by calendar period, daily and weekly by position.
    const point=spec.frequency==="monthly"||spec.frequency==="quarterly"?periodsBefore(history,k*step,spec.frequency):history[k*step];
    if(!point)continue;
    const value=moveAt(history,history.indexOf(point),spec);
    if(value!==null)prior.push(Math.abs(value));
  }
  if(prior.length<MIN_PRIOR_MOVES)return null;
  const typical=prior.reduce((sum,value)=>sum+value,0)/prior.length;
  if(typical===0)return null;
  return {
    id:spec.id,
    sentence:`${spec.label[0].toUpperCase()}${spec.label.slice(1)} ${formatMove(spec.unit,move)} ${windowWords(spec.frequency)}, now ${spec.format(newest.value)}`,
    move,ratio:Math.abs(move)/typical,observedAt:newest.observationDate,source:spec.source,
  };
}

/** The `limit` most unusual moves among series with a reading in the last week, most unusual first. */
export function weeklyMovers(entries:readonly {spec:MoverSpec;history:readonly MoverPoint[]|undefined}[],now:Date,limit=5):Mover[]{
  return entries.flatMap(({spec,history})=>{const mover=moverFor(spec,history,now);return mover?[mover]:[];})
    .sort((a,b)=>b.ratio-a.ratio||a.id.localeCompare(b.id)).slice(0,limit);
}

/** A year-over-year history from an index history (e.g. CPI → inflation rate), keeping each point's arrival time. */
export function yoyHistory(history:readonly MoverPoint[]|undefined,frequency:SeriesFrequency):MoverPoint[]{
  if(!history)return [];
  return history.flatMap((point,index)=>{const value=yearOverYear(history.slice(index),frequency);return value===null?[]:[{...point,value}];});
}
