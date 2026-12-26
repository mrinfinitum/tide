// Cards built from stored official series (FRED and SEC filings). Pure functions: every number on a card comes
// from the observations given, the method is named on the card, and a missing or old observation is shown as
// unavailable or stale rather than filled in. Histories are newest first, as the repository returns them.

import {absoluteChange,annualizedPercentageChange,isStale,percentageChange} from "@/lib/scoring/calculations";
import type {Tone} from "@/lib/types/dashboard";
import type {MetricDatum} from "@/lib/types/domain";

export interface SeriesPoint{observationDate:string;value:number}
export type SeriesFrequency="daily"|"weekly"|"monthly"|"quarterly";

/** How old the newest observation may be before the card says stale. Official monthly and quarterly series are
 *  published weeks after the period they describe, so the windows allow for the normal release lag. */
export const MAX_AGE_DAYS:Record<SeriesFrequency,number>={daily:10,weekly:21,monthly:100,quarterly:230};
const DAY=86_400_000;

interface BaseSpec{
  id:string;
  label:string;
  /** Shown as the card's source, e.g. "FRED T5YIE". */
  source:string;
  frequency:SeriesFrequency;
  /** True when a rise is good news, false when it is bad news, null when neither. */
  upIsGood:boolean|null;
  /** Trend words for a rise and a fall. */
  words:[up:string,down:string];
  context?:string;
}
export interface LevelSpec extends BaseSpec{kind:"level";format:(value:number)=>string;change:{periods:number;unit:"bp"|"pp"|"pct"|"abs";label:string;absFormat?:(value:number)=>string}}
export interface GrowthSpec extends BaseSpec{kind:"growth";levelFormat:(value:number)=>string}
export interface QuarterlyRateSpec extends BaseSpec{kind:"annualized-qoq"}
export type SeriesSpec=LevelSpec|GrowthSpec|QuarterlyRateSpec;

const fmt=(value:number,digits=1)=>value.toFixed(digits).replace(/\.0+$/,"");
const signed=(value:number,digits=1)=>`${value>=0?"+":""}${fmt(value,digits)}`;
const monthsPerPeriod=(frequency:SeriesFrequency)=>frequency==="quarterly"?3:1;

/** The month a date falls in, shifted by a number of months, as YYYY-MM. */
function monthKey(date:string,shift:number){
  const [y,m]=date.split("-").map(Number);
  const total=y*12+(m-1)+shift;
  return `${Math.floor(total/12)}-${String(total%12+1).padStart(2,"0")}`;
}

/** The observation for the period `periods` steps before the newest (monthly or quarterly: matched by month, so a
 *  gap in the data gives null rather than the wrong period; daily and weekly: by position). */
export function periodsBefore(history:readonly SeriesPoint[],periods:number,frequency:SeriesFrequency):SeriesPoint|null{
  const newest=history[0];
  if(!newest)return null;
  if(frequency==="daily"||frequency==="weekly")return history[periods]??null;
  const key=monthKey(newest.observationDate,-periods*monthsPerPeriod(frequency));
  return history.find((point)=>point.observationDate.slice(0,7)===key)??null;
}

const periodsPerYear=(frequency:SeriesFrequency)=>frequency==="quarterly"?4:frequency==="monthly"?12:frequency==="weekly"?52:252;

/** Year-over-year growth of the newest observation, or of the one `offset` periods earlier. */
export function yearOverYear(history:readonly SeriesPoint[],frequency:SeriesFrequency,offset=0):number|null{
  const year=periodsPerYear(frequency);
  const base=offset?periodsBefore(history,offset,frequency):history[0]??null;
  if(!base)return null;
  const shifted=history.slice(history.indexOf(base));
  return percentageChange(base.value,periodsBefore(shifted,year,frequency)?.value);
}

const toneFor=(change:number|null,upIsGood:boolean|null):Tone=>change===null||Math.abs(change)<1e-9||upIsGood===null?"neutral":(change>0)===upIsGood?"positive":"negative";
const directionFor=(change:number|null)=>change===null||Math.abs(change)<1e-9?"flat" as const:change>0?"up" as const:"down" as const;
const periodWord=(frequency:SeriesFrequency,periods:number)=>frequency==="quarterly"?`${periods}Q`:frequency==="monthly"?`${periods}M`:frequency==="weekly"?`${periods}W`:`${periods}D`;

/** One card from one series. Null when there is no observation at all (the card is then left off the page). */
export function seriesMetric(spec:SeriesSpec,history:readonly SeriesPoint[]|undefined,now:Date):MetricDatum|null{
  const newest=history?.[0];
  if(!history||!newest)return null;
  const stale=isStale(new Date(`${newest.observationDate}T00:00:00Z`),now,MAX_AGE_DAYS[spec.frequency]*DAY);
  const base={id:spec.id,label:spec.label,source:spec.source,observedAt:newest.observationDate,freshness:stale?"stale" as const:"fresh" as const};
  let value:string,change:string,move:number|null,context=spec.context;
  if(spec.kind==="level"){
    const prior=periodsBefore(history,spec.change.periods,spec.frequency);
    const diff=spec.change.unit==="pct"?percentageChange(newest.value,prior?.value):absoluteChange(newest.value,prior?.value);
    value=spec.format(newest.value);
    change=diff===null?`${spec.change.label} change unavailable`
      :spec.change.unit==="bp"?`${signed(Math.round(diff*100),0)} bp ${spec.change.label}`
      :spec.change.unit==="pp"?`${signed(diff,2)} pp ${spec.change.label}`
      :spec.change.unit==="pct"?`${signed(diff)}% ${spec.change.label}`
      :`${spec.change.absFormat?`${diff>=0?"+":"−"}${spec.change.absFormat(Math.abs(diff))}`:signed(diff)} ${spec.change.label}`;
    move=diff;
  }else if(spec.kind==="growth"){
    const yoy=yearOverYear(history,spec.frequency);
    const step=spec.frequency==="quarterly"?1:3;
    const prior=yearOverYear(history,spec.frequency,step);
    const diff=absoluteChange(yoy,prior);
    value=yoy===null?"Unavailable":`${signed(yoy)}%`;
    change=diff===null?"Year-over-year growth":`${signed(diff,1)} pp vs ${periodWord(spec.frequency,step)} ago`;
    context=[`Latest level ${spec.levelFormat(newest.value)}. Year-over-year change.`,spec.context].filter(Boolean).join(" ");
    move=yoy;
  }else{
    const prev=periodsBefore(history,1,spec.frequency);
    const rate=annualizedPercentageChange(newest.value,prev?.value,4);
    const prevRate=prev?annualizedPercentageChange(prev.value,periodsBefore(history.slice(history.indexOf(prev)),1,spec.frequency)?.value,4):null;
    const diff=absoluteChange(rate,prevRate);
    const yoy=yearOverYear(history,spec.frequency);
    value=rate===null?"Unavailable":`${signed(rate)}%`;
    change=diff===null?"Annualized, vs prior quarter":`${signed(diff,1)} pp vs prior quarter`;
    context=[`Quarter-on-quarter growth at an annual rate.${yoy===null?"":` ${signed(yoy)}% on a year earlier.`}`,spec.context].filter(Boolean).join(" ");
    move=rate;
  }
  if(stale)return{...base,value,change,context:`${context?`${context} `:""}The newest observation is older than this series' usual release lag allows.`,trend:"Stale",direction:"flat",tone:"neutral"};
  return{...base,value,change,context,trend:move===null?"Unavailable":move>0?spec.words[0]:move<0?spec.words[1]:"Unchanged",direction:directionFor(move),tone:toneFor(move,spec.upIsGood)};
}

export const usd=(billions:number)=>billions>=1000?`$${fmt(billions/1000,2)}T`:`$${fmt(billions,billions>=100?0:1)}B`;
export const percentLevel=(value:number)=>`${fmt(value,2)}%`;
export const thousandsAsMillions=(value:number)=>`${fmt(value/1000,2)}M`;
export const thousandsLevel=(value:number)=>`${Math.round(value).toLocaleString("en-US")}K`;
export const indexLevel=(value:number)=>fmt(value,1);
