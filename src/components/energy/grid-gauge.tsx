import type {GridUse} from "@/lib/energy/grid";

// The Energy hero's gauge: how much of the US grid's capacity was in use in the newest month, from lib/energy/grid.ts.
// The number in the middle and the lines under it carry every value; the arc only draws the same percentage.
const fmtMonth=(date:string)=>new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US",{month:"short",year:"numeric",timeZone:"UTC"});

export function GridGauge({grid}:{grid:GridUse|null}){
  if(!grid)return <div className="hero-inset"><p className="text-[15px] leading-7 text-inverse-muted">Grid utilisation has no stored reading yet. It arrives with the daily FRED fetch.</p></div>;
  const r=88,c=2*Math.PI*r,sweep=0.75;
  const fill=Math.max(0,Math.min(1,grid.percent/100));
  const change=grid.yearChange;
  return <figure className="mx-auto w-full max-w-[25rem]">
    <svg viewBox="0 0 220 210" className="w-full" role="img" aria-label={`${grid.percent.toFixed(1)} percent of US grid capacity was in use in ${fmtMonth(grid.observedAt)}.`}>
      <g transform="rotate(135 110 110)">
        <circle cx="110" cy="110" r={r} fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="14" strokeLinecap="round" strokeDasharray={`${c*sweep} ${c}`}/>
        <circle cx="110" cy="110" r={r} fill="none" stroke="var(--hue-6)" strokeWidth="14" strokeLinecap="round" strokeDasharray={`${c*sweep*fill} ${c}`}/>
      </g>
      <text x="110" y="96" textAnchor="middle" className="fill-[#b9bcc1] text-[10px] uppercase tracking-[.14em]">Grid in use</text>
      <text x="110" y="134" textAnchor="middle" className="number fill-current text-[46px]">{grid.percent.toFixed(1)}<tspan className="text-[20px]">%</tspan></text>
      <text x="110" y="156" textAnchor="middle" className="fill-[#b9bcc1] text-[11px]">{grid.headroom.toFixed(1)}% spare</text>
      <text x="44" y="200" textAnchor="middle" className="fill-[#b9bcc1] text-[11px]">0%</text>
      <text x="176" y="200" textAnchor="middle" className="fill-[#b9bcc1] text-[11px]">100%</text>
    </svg>
    <figcaption className="mt-2 space-y-1 text-center text-[13px] leading-5 text-inverse-muted">
      <p>Share of US power generation and delivery capacity in use, {fmtMonth(grid.observedAt)}{grid.stale&&<span className="!text-[#ff8a9a]"> · stale</span>}.</p>
      <p>{change===null?"No year-ago month to compare.":`${change>=0?"+":"−"}${Math.abs(change).toFixed(1)} points on a year ago`} · 12-month high {grid.high.value.toFixed(1)}% ({fmtMonth(grid.high.observationDate)})</p>
      <p className="meta !text-inverse-muted">A monthly average; peak hours run higher. {grid.source}, Federal Reserve.</p>
    </figcaption>
  </figure>;
}
