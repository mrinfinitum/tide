import type {ReactNode} from "react";
import {statParts} from "./stat-parts";

export type HeroTone="teal"|"amber"|"violet"|"blue"|"green";
const TONE:Record<HeroTone,string>={teal:"glow-teal",amber:"glow-amber",violet:"glow-violet",blue:"glow-blue",green:"glow-green"};

export type HeroStat={value:ReactNode;label:string};

/**
 * The page header: a dark panel with a soft wash in the page's color (a calmer cousin of the threat index's
 * glow), the title and a short lede on the left and, where the page has one, its own visual on the right.
 * Stat tiles are for pages whose numbers are the point; pages without a visual get the compact form.
 * leadVisual: shown above the title on phones and tablets only, like the threat index's gauge, for a page whose
 * chart is its headline. The page hides its own copy of that chart inside `visual` below lg.
 */
export function PageHero({tone,deep,eyebrow,title,lede,stats,actions,note,visual,leadVisual,id}:{tone:HeroTone;/** A darker panel, for a visual that needs the contrast. */deep?:boolean;eyebrow:string;title:ReactNode;lede:ReactNode;stats?:HeroStat[];actions?:ReactNode;note?:ReactNode;visual?:ReactNode;leadVisual?:ReactNode;id?:string}){
  const compact=!visual;
  return <header id={id} className={`glow-panel glow-soft hero-frame ${TONE[tone]} ${deep?"glow-deep":""} grid items-center gap-10 rounded-panel px-6 md:px-10 ${compact?"py-9 md:py-11":"py-10 md:py-12 lg:grid-cols-[1.05fr_.95fr]"}`}>
    {leadVisual&&<div className="min-w-0 lg:hidden">{leadVisual}</div>}
    <div className="min-w-0">
      <p className="eyebrow kicker !text-inverse-muted [--kicker:var(--glow-a)]">{eyebrow}</p>
      <h1 className="display mt-4 text-[clamp(2.3rem,4.6vw,3.75rem)] leading-[1]">{title}</h1>
      <div className="mt-4 max-w-xl text-[17px] leading-7 text-pretty text-inverse-muted">{lede}</div>
      {stats&&stats.length>0&&<HeroStats stats={stats}/>}
      {actions&&<div className="mt-7 flex flex-wrap items-center gap-2">{actions}</div>}
      {note&&<p className="meta mt-5 !text-inverse-muted">{note}</p>}
    </div>
    {visual&&<div className="min-w-0">{visual}</div>}
  </header>;
}

/**
 * The hero's number row, read like an instrument: on phones a short list of label-and-value lines; from sm up,
 * columns divided by thin rules, every figure on one shared baseline (a subgrid row) however its label wraps.
 * Units and currency marks sit smaller than the figure, so long values such as 19.4¢/kWh stay on one line.
 */
function HeroStats({stats}:{stats:HeroStat[]}){
  return <dl className="mt-8 max-w-xl border-t border-white/10 sm:grid sm:grid-cols-3 sm:grid-rows-[auto_auto] sm:gap-x-5 sm:pt-6">
    {stats.map((stat)=><div key={stat.label} className="flex items-baseline justify-between gap-6 border-b border-white/[.07] py-3 last:border-b-0 sm:row-span-2 sm:grid sm:grid-rows-subgrid sm:gap-y-2.5 sm:border-b-0 sm:border-l sm:border-white/[.12] sm:py-0 sm:pl-4">
      <dt className="eyebrow !text-inverse-muted text-balance sm:order-2 sm:self-start">{label(stat.label)}</dt>
      <dd className="number whitespace-nowrap text-[24px] leading-none sm:order-1 sm:self-end sm:text-[clamp(1.6rem,2.2vw,2rem)]">{figure(stat.value)}</dd>
    </div>)}
  </dl>;
}

/** Hyphenated words ("low-carbon") never break at their hyphen. */
function label(text:string):ReactNode{
  return text.split(/(\S*-\S*)/).map((part,index)=>part.includes("-")?<span key={index} className="whitespace-nowrap">{part}</span>:part);
}

function figure(value:ReactNode):ReactNode{
  if(typeof value!=="string") return value;
  const parts=statParts(value);
  if(!parts) return value;
  return <>{parts.lead&&<span className={`mr-[.05em] text-inverse-muted ${/[~≈]/.test(parts.lead)?"text-[.75em]":"align-[.3em] text-[.58em]"}`}>{parts.lead}</span>}{parts.figure}{parts.unit&&<span className="ml-[.1em] text-[.6em] tracking-normal text-inverse-muted">{parts.unit}</span>}</>;
}
