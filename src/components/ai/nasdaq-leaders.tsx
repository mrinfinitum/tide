import type {NasdaqLeader} from "@/lib/types/ai-capital";

const money=(value:number|null)=>value===null?"Unavailable":new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:value>=1000?0:2}).format(value);
const cap=(value:number|null)=>{if(value===null)return"Unavailable";if(value>=1e12)return`$${(value/1e12).toFixed(2)}T`;if(value>=1e9)return`$${(value/1e9).toFixed(0)}B`;return`$${new Intl.NumberFormat("en-US",{maximumFractionDigits:0}).format(value)}`;};
const pct=(value:number|null)=>value===null?"—":`${value>0?"+":""}${value.toFixed(1)}%`;
const arrow=(value:number|null)=>value===null?"→":value>0?"↑":value<0?"↓":"→";
const tone=(value:number|null)=>value===null?"text-muted":value>0?"positive":value<0?"negative":"text-muted";

export function NasdaqLeaders({leaders}:{leaders:readonly NasdaqLeader[]}){
  return <div className="border-y hairline">
    <div className="hidden grid-cols-[.55fr_1.35fr_.8fr_.62fr_.62fr_.62fr_.8fr] gap-4 bg-inverse px-5 py-3 text-inverse-muted md:grid"><span className="eyebrow !text-inverse-muted">Ticker</span><span className="eyebrow !text-inverse-muted">Company / role</span><span className="eyebrow !text-inverse-muted">Price</span><span className="eyebrow !text-inverse-muted">1D</span><span className="eyebrow !text-inverse-muted">1M</span><span className="eyebrow !text-inverse-muted">3M</span><span className="eyebrow !text-inverse-muted">Market cap</span></div>
    {leaders.map((leader)=><article key={leader.symbol} className={`${leader.tone==="positive"?"signal-positive-row":leader.tone==="negative"?"signal-negative-row":"signal-neutral-row"} border-b hairline last:border-b-0`}>
      <div className="grid gap-5 px-5 py-6 md:grid-cols-[.55fr_1.35fr_.8fr_.62fr_.62fr_.62fr_.8fr] md:items-center md:gap-4"><div><span className="font-mono text-xl font-semibold">{leader.symbol}</span><span className={`ml-3 text-xl md:hidden ${tone(leader.threeMonthChange)}`}>{arrow(leader.threeMonthChange)}</span></div><div><h3 className="font-medium">{leader.name}</h3><p className="mt-1 text-xs leading-5 text-muted">{leader.role}</p></div><div><p className="eyebrow md:hidden">Price</p><p className="number mt-1 text-xl md:mt-0">{money(leader.price)}</p></div>{([['1D',leader.dayChange],['1M',leader.oneMonthChange],['3M',leader.threeMonthChange]] as const).map(([label,value])=><div key={label}><p className="eyebrow md:hidden">{label}</p><p className={`mt-1 flex items-center gap-1.5 font-mono font-semibold md:mt-0 ${tone(value)}`}><span className="text-xl leading-none">{arrow(value)}</span>{pct(value)}</p></div>)}<div><p className="eyebrow md:hidden">Market cap</p><p className="mt-1 font-mono font-semibold md:mt-0">{cap(leader.marketCap)}</p></div></div>
      <div className="grid gap-2 border-t hairline px-5 py-3 text-xs leading-5 text-muted md:grid-cols-[.55fr_1.35fr_.8fr_.62fr_.62fr_.62fr_.8fr] md:gap-4"><p className={`font-mono font-semibold uppercase tracking-[.08em] ${leader.tone==="positive"?"positive":leader.tone==="negative"?"negative":"text-muted"}`}>{leader.trend}</p><p className="md:col-span-4">{leader.insight}</p><p className="md:col-span-2 md:text-right">52W {leader.fiftyTwoWeekRange??"Unavailable"}</p></div>
    </article>)}
  </div>;
}
