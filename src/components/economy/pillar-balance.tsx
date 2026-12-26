import {MentionRing} from "@/components/frontier/mention-ring";
import {economyBalance,type PillarBalance} from "@/lib/economy/balance";

// The Economy hero's side panel: a ring of every indicator by tone (improving, weakening, steady), like the tracker
// and threat rings, then each pillar's split as a bar that jumps to its section. All counts come from
// lib/economy/balance.ts; colour never stands alone, since the key beside the ring and every row give the numbers.

const TONES=[["improving","Improving","tone-improving","bg-sea"],["weakening","Weakening","tone-weakening","bg-rust"],["steady","Steady","tone-steady","bg-white/30"],["stale","Stale","tone-stale","bg-white/10"]] as const;

export function PillarBalancePanel({pillars}:{pillars:readonly PillarBalance[]}){
  if(pillars.length===0)return null;
  const all=economyBalance(pillars);
  const tones=TONES.filter(([key])=>key!=="stale"||all.stale>0);
  return <div className="hero-inset">
    <p className="eyebrow kicker !text-inverse-muted [--kicker:var(--accent-from)]">Where the pressure is</p>
    <div className="mt-4 grid grid-cols-[minmax(0,9.5rem)_minmax(0,1fr)] items-center gap-5">
      <MentionRing totals={tones.map(([key,title,hue])=>({key,title,total:all[key],hue}))} caption={`of ${all.total} indicators`}/>
      <ul className="grid gap-2">{tones.map(([key,title,,swatch])=><li key={key} className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-[13px] text-inverse-text"><span aria-hidden className={`h-2 w-2 rounded-full ${swatch}`}/>{title}</span>
        <span className="number text-[18px] leading-none text-inverse-text">{all[key]}</span>
      </li>)}</ul>
    </div>
    <ul className="mt-5 grid gap-0.5 border-t border-white/10 pt-3">{pillars.map((pillar)=>{
      const words=`${pillar.improving} improving, ${pillar.weakening} weakening, ${pillar.steady} steady${pillar.stale?`, ${pillar.stale} stale`:""}`;
      return <li key={pillar.anchor}>
        <a href={`#${pillar.anchor}`} className="group grid grid-cols-[minmax(0,1fr)_6.5rem_2rem] items-center gap-3 rounded-lg px-2 py-1.5 transition-colors hover:bg-white/5" title={words}>
          <span className="truncate text-[14px] text-inverse-text group-hover:underline">{pillar.group}<span className="sr-only">: {words}</span></span>
          <span aria-hidden className="flex h-2 gap-0.5 overflow-hidden rounded-full">
            {pillar.improving>0&&<span className="h-full rounded-full bg-sea" style={{flex:pillar.improving}}/>}
            {pillar.weakening>0&&<span className="h-full rounded-full bg-rust" style={{flex:pillar.weakening}}/>}
            {pillar.steady>0&&<span className="h-full rounded-full bg-white/30" style={{flex:pillar.steady}}/>}
            {pillar.stale>0&&<span className="h-full rounded-full bg-white/10" style={{flex:pillar.stale}}/>}
          </span>
          <span aria-hidden className="mono text-right text-[11px] text-inverse-muted">{pillar.total}</span>
        </a>
      </li>;
    })}</ul>
    <p className="meta mt-3 !text-inverse-muted">Each indicator&apos;s colour is the one on its card below. Numbers count indicators.</p>
  </div>;
}
