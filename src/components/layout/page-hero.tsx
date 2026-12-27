import type {ReactNode} from "react";

export type HeroTone="teal"|"amber"|"violet"|"blue"|"green";
const TONE:Record<HeroTone,string>={teal:"glow-teal",amber:"glow-amber",violet:"glow-violet",blue:"glow-blue",green:"glow-green"};

export type HeroStat={value:ReactNode;label:string};

/**
 * The page header: a dark panel with a soft wash in the page's colour (a calmer cousin of the threat index's
 * glow), the title and a short lede on the left and, where the page has one, its own visual on the right.
 * Stat tiles are for pages whose numbers are the point; pages without a visual get the compact form.
 * leadVisual: shown above the title on phones and tablets only, like the threat index's gauge, for a page whose
 * chart is its headline. The page hides its own copy of that chart inside `visual` below lg.
 */
export function PageHero({tone,eyebrow,title,lede,stats,actions,note,visual,leadVisual,id}:{tone:HeroTone;eyebrow:string;title:ReactNode;lede:ReactNode;stats?:HeroStat[];actions?:ReactNode;note?:ReactNode;visual?:ReactNode;leadVisual?:ReactNode;id?:string}){
  const compact=!visual;
  return <header id={id} className={`glow-panel glow-soft hero-frame ${TONE[tone]} grid items-center gap-10 rounded-panel px-6 md:px-10 ${compact?"py-9 md:py-11":"py-10 md:py-12 lg:grid-cols-[1.05fr_.95fr]"}`}>
    {leadVisual&&<div className="min-w-0 lg:hidden">{leadVisual}</div>}
    <div className="min-w-0">
      <p className="eyebrow kicker !text-inverse-muted [--kicker:var(--glow-a)]">{eyebrow}</p>
      <h1 className="display mt-4 text-[clamp(2.3rem,4.6vw,3.75rem)] leading-[1]">{title}</h1>
      <div className="mt-4 max-w-xl text-[17px] leading-7 text-pretty text-inverse-muted">{lede}</div>
      {stats&&stats.length>0&&<dl className="mt-7 grid max-w-md grid-cols-3 gap-4 border-t border-white/10 pt-5">{stats.map((stat)=><div key={stat.label} className="flex flex-col-reverse">
        <dt className="eyebrow mt-1 !text-inverse-muted">{stat.label}</dt><dd className="number text-[28px] leading-none">{stat.value}</dd>
      </div>)}</dl>}
      {actions&&<div className="mt-7 flex flex-wrap items-center gap-2">{actions}</div>}
      {note&&<p className="meta mt-5 !text-inverse-muted">{note}</p>}
    </div>
    {visual&&<div className="min-w-0">{visual}</div>}
  </header>;
}
