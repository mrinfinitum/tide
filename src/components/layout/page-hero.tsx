import type {ReactNode} from "react";

export type HeroTone="rose"|"teal"|"amber"|"violet"|"blue"|"green";
const TONE:Record<HeroTone,string>={rose:"",teal:"glow-teal",amber:"glow-amber",violet:"glow-violet",blue:"glow-blue",green:"glow-green"};

export type HeroStat={value:ReactNode;label:string};

/**
 * The colored page header, after the threat index: a dark glowing panel with the title, a short lede, up to
 * three stat tiles and actions on the left, and the page's own visual on the right.
 */
export function PageHero({tone,tag,title,lede,stats,actions,note,visual,id}:{tone:HeroTone;tag:string;title:ReactNode;lede:ReactNode;stats?:HeroStat[];actions?:ReactNode;note?:ReactNode;visual?:ReactNode;id?:string}){
  return <header id={id} className={`glow-panel ${TONE[tone]} grid items-center gap-10 rounded-[20px] px-6 py-10 md:px-10 md:py-14 ${visual?"lg:grid-cols-[1.1fr_.9fr]":""}`}>
    <div className="min-w-0">
      <p className="tag !bg-white !text-black">{tag}</p>
      <h1 className="display mt-5 text-[clamp(2.6rem,6vw,5.25rem)] leading-[.95]">{title}</h1>
      <div className="mt-5 max-w-xl text-lg leading-8 text-inverse-muted">{lede}</div>
      {stats&&stats.length>0&&<dl className="mt-7 grid max-w-xl grid-cols-3 gap-2">{stats.map((stat)=><div key={stat.label} className="flex flex-col-reverse rounded-2xl bg-white/[.06] p-4 ring-1 ring-white/10 backdrop-blur-sm">
        <dt className="eyebrow mt-2 !text-inverse-muted">{stat.label}</dt><dd className="number text-3xl">{stat.value}</dd>
      </div>)}</dl>}
      {actions&&<div className="mt-7 flex flex-wrap items-center gap-2">{actions}</div>}
      {note&&<p className="eyebrow mt-6 !text-inverse-muted">{note}</p>}
    </div>
    {visual&&<div className="min-w-0">{visual}</div>}
  </header>;
}
