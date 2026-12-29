import type {MetricDatum} from "@/lib/types/domain";
import {MOVE_LEVEL_WORDS,type MoveLevel} from "@/lib/markets/move-level";

// Colour for a series' move level (computed in lib/markets/move-level.ts): green favourable, yellow quiet, orange
// unfavourable, red sharp. Always beside the arrow and the trend word, so it is never the only signal.
export const MOVE_TEXT:Record<MoveLevel,string>={favourable:"text-[var(--mv-favourable)]",quiet:"text-[var(--mv-quiet)]",unfavourable:"text-[var(--mv-unfavourable)]",sharp:"text-[var(--mv-sharp)]"};
export const MOVE_STROKE:Record<MoveLevel,string>={favourable:"var(--mv-favourable)",quiet:"var(--mv-quiet)",unfavourable:"var(--mv-unfavourable)",sharp:"var(--mv-sharp)"};
const MOVE_DOT:Record<MoveLevel,string>={favourable:"bg-[var(--mv-favourable)]",quiet:"bg-[var(--mv-quiet)]",unfavourable:"bg-[var(--mv-unfavourable)]",sharp:"bg-[var(--mv-sharp)]"};
export const ARROW={up:"↑",down:"↓",flat:"→"} as const;

export const moveText=(metric:MetricDatum,fallback="text-muted")=>metric.move?MOVE_TEXT[metric.move.level]:fallback;

/** The arrow and trend word in the move's colour, with the level spelled out for screen readers and on hover. */
export function MoveTrend({metric,className="",fallback}:{metric:MetricDatum;className?:string;fallback?:string}){
  const words=metric.move?MOVE_LEVEL_WORDS[metric.move.level]:undefined;
  return <span className={`whitespace-nowrap ${moveText(metric,fallback)} ${className}`} title={words}>
    <span aria-hidden className="mr-1">{ARROW[metric.direction]}</span>{metric.trend}{words&&<span className="sr-only"> ({words})</span>}
  </span>;
}

const LEVELS:readonly MoveLevel[]=["favourable","quiet","unfavourable","sharp"];
const SHORT:Record<MoveLevel,string>={favourable:"Favourable",quiet:"Quiet",unfavourable:"Unfavourable",sharp:"Sharp, unfavourable"};

export function MoveLegend({className=""}:{className?:string}){
  return <ul className={`flex flex-wrap items-center gap-x-4 gap-y-1.5 ${className}`} aria-label="Colour key">{LEVELS.map((level)=><li key={level} className="flex items-center gap-1.5"><span aria-hidden className={`size-2 rounded-full ${MOVE_DOT[level]}`}/>{SHORT[level]}</li>)}</ul>;
}
