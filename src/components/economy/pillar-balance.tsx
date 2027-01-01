import {MentionRing} from "@/components/frontier/mention-ring";
import {economyBalance,type PillarBalance} from "@/lib/economy/balance";

// The Economy page's overview graphics. All counts come from lib/economy/balance.ts, and color never stands
// alone: the legend under the ring and every pillar row give the numbers in text.

const TONES=[["improving","Improving","tone-improving","bg-sea"],["weakening","Weakening","tone-weakening","bg-rust"],["steady","Steady","tone-steady","bg-white/30"],["stale","Stale","tone-stale","bg-white/10"]] as const;

/** The hero's graphic: every indicator by tone in one large ring, sized like the Threat Index dial. */
export function EconomyRing({pillars}:{pillars:readonly PillarBalance[]}){
  if(pillars.length===0)return null;
  const all=economyBalance(pillars);
  const tones=TONES.filter(([key])=>key!=="stale"||all.stale>0);
  return <div className="mx-auto w-full max-w-[25rem]">
    <MentionRing totals={tones.map(([key,title,hue])=>({key,title,total:all[key],hue}))} caption={`of ${all.total} indicators`}/>
    <ul className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-1.5 text-[13px] text-inverse-muted">{tones.map(([key,title,,swatch])=><li key={key} className="flex items-center gap-2">
      <span aria-hidden className={`h-2 w-2 rounded-full ${swatch}`}/>{title}<span className="number text-[15px] text-inverse-text">{all[key]}</span>
    </li>)}</ul>
  </div>;
}

/** Each pillar's split as a bar that jumps to its section, in a card under the hero. */
export function PillarBalanceCard({pillars}:{pillars:readonly PillarBalance[]}){
  if(pillars.length===0)return null;
  return <section aria-labelledby="pressure" className="card px-6 py-6 md:px-10 md:py-7">
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <h2 id="pressure" className="eyebrow kicker">Where the pressure is</h2>
      <p className="meta">Each indicator&apos;s color is the one on its card below. Numbers count indicators.</p>
    </div>
    <ul className="mt-4 grid gap-x-10 gap-y-0.5 md:grid-cols-2">{pillars.map((pillar)=>{
      const words=`${pillar.improving} improving, ${pillar.weakening} weakening, ${pillar.steady} steady${pillar.stale?`, ${pillar.stale} stale`:""}`;
      return <li key={pillar.anchor}>
        <a href={`#${pillar.anchor}`} className="group grid grid-cols-[minmax(0,1fr)_minmax(4rem,6rem)_1.5rem] sm:grid-cols-[minmax(0,1fr)_minmax(5rem,9rem)_1.5rem] items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-[var(--hairline)]" title={words}>
          <span className="text-[15px] leading-snug sm:truncate group-hover:underline">{pillar.group}<span className="sr-only">: {words}</span></span>
          <span aria-hidden className="flex h-2 gap-0.5 overflow-hidden rounded-full">
            {pillar.improving>0&&<span className="h-full rounded-full bg-sea" style={{flex:pillar.improving}}/>}
            {pillar.weakening>0&&<span className="h-full rounded-full bg-rust" style={{flex:pillar.weakening}}/>}
            {pillar.steady>0&&<span className="h-full rounded-full bg-muted/40" style={{flex:pillar.steady}}/>}
            {pillar.stale>0&&<span className="h-full rounded-full bg-muted/15" style={{flex:pillar.stale}}/>}
          </span>
          <span aria-hidden className="mono text-right text-[12px] text-muted">{pillar.total}</span>
        </a>
      </li>;
    })}</ul>
  </section>;
}
