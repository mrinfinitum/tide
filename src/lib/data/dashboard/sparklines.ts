// Twelve-month sparklines for indicator cards, from stored observations only. Pure functions: a sparkline shows
// the same quantity as the card's headline number (a level, a year-over-year rate, a monthly change or a spread),
// oldest point first, and is left off when there are too few observations to draw a line.
// Histories come in newest first, as the repository returns them.

import {absoluteChange} from "@/lib/scoring/calculations";
import {periodsBefore,yearOverYear,type SeriesFrequency,type SeriesPoint,type SeriesSpec} from "./series-metrics";

export interface SparkPoint{date:string;value:number}
/** Points oldest first, and what they show ("10Y yield, %"), for the chart's accessible label. */
export interface Spark{points:SparkPoint[];label:string}

const DAY=86_400_000;
/** Fewer points than this and the card shows no sparkline. */
export const MIN_SPARK_POINTS=4;
/** Daily series are thinned to at most this many points; the newest point is always kept. */
export const MAX_SPARK_POINTS=60;

const time=(date:string)=>Date.parse(`${date}T00:00:00Z`);

/** The observations within `months` months of the newest one, newest first. */
export function withinMonths(history:readonly SeriesPoint[],months=12):SeriesPoint[]{
  const newest=history[0];
  if(!newest)return [];
  const cutoff=time(newest.observationDate)-months*30.44*DAY;
  return history.filter((point)=>time(point.observationDate)>=cutoff);
}

/** Keep every nth point counted back from the newest, so the latest reading is always drawn. Oldest first in and out. */
export function thin(points:readonly SparkPoint[],max=MAX_SPARK_POINTS):SparkPoint[]{
  if(points.length<=max)return [...points];
  const step=Math.ceil(points.length/max);
  const kept:SparkPoint[]=[];
  for(let i=points.length-1;i>=0;i-=step)kept.push(points[i]);
  return kept.reverse();
}

const finish=(newestFirst:SparkPoint[],label:string):Spark|null=>{
  const points=thin(newestFirst.filter((point)=>Number.isFinite(point.value)).reverse());
  return points.length>=MIN_SPARK_POINTS?{points,label}:null;
};

/** The series' own level over the last year, optionally rescaled (e.g. thousands to millions). */
export function levelSpark(history:readonly SeriesPoint[]|undefined,label:string,scale=(value:number)=>value):Spark|null{
  if(!history?.length)return null;
  return finish(withinMonths(history).map((point)=>({date:point.observationDate,value:scale(point.value)})),label);
}

/** Year-over-year growth at each observation of the last year (monthly or quarterly series). */
export function yoySpark(history:readonly SeriesPoint[]|undefined,frequency:SeriesFrequency,label:string):Spark|null{
  if(!history?.length)return null;
  const recent=withinMonths(history);
  const points=recent.flatMap((point)=>{const value=yearOverYear(history.slice(history.indexOf(point)),frequency);return value===null?[]:[{date:point.observationDate,value}];});
  return finish(points,label);
}

/** The change from one period to the next (e.g. jobs added each month), over the last year. */
export function changeSpark(history:readonly SeriesPoint[]|undefined,frequency:SeriesFrequency,label:string):Spark|null{
  if(!history?.length)return null;
  const points=withinMonths(history).flatMap((point)=>{
    const rest=history.slice(history.indexOf(point));
    const diff=absoluteChange(point.value,periodsBefore(rest,1,frequency)?.value);
    return diff===null?[]:[{date:point.observationDate,value:diff}];
  });
  return finish(points,label);
}

/** a − b on the dates both series have (e.g. the 10-year minus the 2-year yield), scaled. */
export function spreadSpark(a:readonly SeriesPoint[]|undefined,b:readonly SeriesPoint[]|undefined,label:string,scale=(value:number)=>value):Spark|null{
  if(!a?.length||!b?.length)return null;
  const other=new Map(b.map((point)=>[point.observationDate,point.value]));
  const points=withinMonths(a).flatMap((point)=>{const value=other.get(point.observationDate);return value===undefined?[]:[{date:point.observationDate,value:scale(point.value-value)}];});
  return finish(points,label);
}

/** Annualized quarter-on-quarter growth at each quarter of the last year. */
function quarterlyRateSpark(history:readonly SeriesPoint[],label:string):Spark|null{
  const points=withinMonths(history,15).flatMap((point)=>{
    const rest=history.slice(history.indexOf(point));
    const prev=periodsBefore(rest,1,"quarterly");
    if(!prev||prev.value<=0||point.value<=0)return [];
    return [{date:point.observationDate,value:((point.value/prev.value)**4-1)*100}];
  });
  return finish(points,label);
}

/** The sparkline that matches a catalogue card: its level, its year-over-year rate or its quarterly rate. */
export function seriesSpark(spec:SeriesSpec,history:readonly SeriesPoint[]|undefined):Spark|null{
  if(!history?.length)return null;
  if(spec.kind==="level")return levelSpark(history,`${spec.label}, last 12 months`);
  if(spec.kind==="growth")return yoySpark(history,spec.frequency,`${spec.label}, year-over-year %, last 12 months`);
  return quarterlyRateSpark(history,`${spec.label}, annualized %, last 12 months`);
}

/** SVG path geometry for a sparkline in a width × height box with `pad` inside the edges. */
export function sparkGeometry(values:readonly number[],width:number,height:number,pad=2):{d:string;end:{x:number;y:number}}|null{
  if(values.length<2)return null;
  const min=Math.min(...values),max=Math.max(...values);
  const span=max-min||1;
  const x=(i:number)=>pad+i/(values.length-1)*(width-2*pad);
  const y=(v:number)=>max===min?height/2:pad+(max-v)/span*(height-2*pad);
  const d=values.map((v,i)=>`${i?"L":"M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  return {d,end:{x:x(values.length-1),y:y(values.at(-1)!)}};
}
