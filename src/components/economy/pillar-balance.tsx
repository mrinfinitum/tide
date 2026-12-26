import type {PillarBalance} from "@/lib/economy/balance";

// The Economy hero's side panel: each pillar's indicators split into improving, weakening and steady (counts from
// lib/economy/balance.ts), and each row jumps to its pillar below. Identity never rests on colour alone: the
// legend names the three colours and every row reads out its counts in words.

const LEGEND=[["bg-sea","Improving"],["bg-rust","Weakening"],["bg-white/30","Steady"]] as const;

export function PillarBalancePanel({pillars}:{pillars:readonly PillarBalance[]}){
  if(pillars.length===0)return null;
  const stale=pillars.reduce((sum,pillar)=>sum+pillar.stale,0);
  return <div className="hero-inset">
    <p className="eyebrow kicker !text-inverse-muted [--kicker:var(--accent-from)]">Where the pressure is</p>
    <ul aria-hidden className="mt-3 flex flex-wrap gap-x-4 gap-y-1">{LEGEND.map(([swatch,label])=><li key={label} className="mono flex items-center gap-1.5 text-[11px] text-inverse-muted"><span className={`h-2 w-2 rounded-full ${swatch}`}/>{label}</li>)}</ul>
    <ul className="mt-4 grid gap-1">{pillars.map((pillar)=>{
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
    <p className="meta mt-3 !text-inverse-muted">Each indicator&apos;s colour is the one on its card below. Numbers count indicators{stale?`; ${stale} stale, shown faint`:""}.</p>
  </div>;
}
